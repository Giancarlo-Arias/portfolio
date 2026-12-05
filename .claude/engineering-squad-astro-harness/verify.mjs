#!/usr/bin/env node
import { readFileSync, existsSync, realpathSync } from "node:fs";
import { resolve, relative, isAbsolute, sep } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export function inside(root, path) {
  if (typeof path !== "string") throw Error("Invalid component path");
  const cwd = realpathSync(resolve(root, path));
  const rel = relative(realpathSync(root), cwd);
  if (rel === ".." || rel.startsWith(".." + sep) || isAbsolute(rel)) throw Error("Component escapes project root");
  return cwd;
}
export function checkConfig(config, root) {
  if (!Array.isArray(config.components) || !config.components.length) throw Error("No components configured");
  const names = new Set();
  return config.components.map(c => {
    if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(c.name ?? "") || names.has(c.name) || !Array.isArray(c.checks) || !c.checks.length) throw Error("Invalid or duplicate component name/checks");
    names.add(c.name);
    const cwd = inside(root, c.path), setupCwd = inside(root, c.setupPath ?? c.path);
    if (c.setup !== undefined && (typeof c.setup !== "string" || !c.setup.trim())) throw Error("Invalid setup");
    const checks = new Set();
    for (const check of c.checks) {
      if (typeof check.name !== "string" || !check.name.trim() || checks.has(check.name) || typeof check.run !== "string" || !check.run.trim()) throw Error("Invalid or duplicate check");
      checks.add(check.name);
    }
    return {...c, cwd, setupCwd};
  });
}
export function verify(config, root, { setup = false, components = [], execute = (cmd,cwd) => spawnSync(cmd,{cwd,shell:true,stdio:"inherit",timeout:600000}) } = {}) {
  const all = checkConfig(config,root);
  for (const name of components) if (!all.some(c => c.name === name)) throw Error("Unknown component: " + name);
  const selected = components.length ? all.filter(c => components.includes(c.name)) : all;
  const results = [];
  const invoke = (c, name, command, cwd) => {
    let r;
    try { r = execute(command,cwd); } catch (error) { r = {error}; }
    const ok = r?.status === 0 && !r.error && !r.signal;
    results.push({component:c.name,check:name,ok, status:r?.status ?? null, ...(r?.error ? {error:r.error.message} : {}), ...(r?.signal ? {signal:r.signal} : {})});
    return ok;
  };
  const setups = new Map();
  for (const c of selected) {
    if (setup && c.setup) {
      const key = JSON.stringify([c.setupCwd,c.setup]);
      let ok;
      if (setups.has(key)) {
        ok = setups.get(key);
        results.push({component:c.name,check:"setup",ok,reused:true});
      } else {
        ok = invoke(c,"setup",c.setup,c.setupCwd);
        setups.set(key,ok);
      }
      if (!ok) {
        for (const k of c.checks) results.push({component:c.name,check:k.name,ok:false,skipped:true});
        continue;
      }
    }
    for (const k of c.checks) invoke(c,k.name,k.run,c.cwd);
  }
  return results;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(process.cwd()), path = resolve(root,".claude/engineering-squad-astro.json");
  try {
    if (!existsSync(path)) throw Error("Run adopt first; no check configuration");
    const options = {setup:false,components:[]};
    const argv = process.argv.slice(2);
    for (let i=0;i<argv.length;i++) {
      if (argv[i] === "--setup") options.setup = true;
      else if (argv[i] === "--component" && argv[i+1] && !argv[i+1].startsWith("--")) options.components.push(argv[++i]);
      else throw Error("Unknown or incomplete argument: " + argv[i]);
    }
    const results = verify(JSON.parse(readFileSync(path,"utf8")),root,options);
    console.table(results);
    if (results.some(x => !x.ok)) process.exitCode=1;
  } catch(e) { console.error(e.message); process.exitCode=1; }
}
