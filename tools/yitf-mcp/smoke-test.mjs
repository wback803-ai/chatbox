import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const root = await mkdtemp(path.join(tmpdir(), "yitf-"));
for (const dir of ["content","captions","hashtags","analytics","rules"]) {
  await mkdir(path.join(root, dir), {recursive:true});
}
for (const platform of ["youtube","instagram","tiktok","facebook"]) {\n  await writeFile(path.join(root,"rules",platform+".md"), `# ${platform} rules\\nRule file for ${platform}.`);\n}
await writeFile(path.join(root,"content","sample.md"), "# Sample\nYITF test record.");

const transport = new StdioClientTransport({
  command: process.execPath,
  args: [path.resolve("tools/yitf-mcp/server.mjs")],
  env: {...process.env, YITF_ROOT:root}
});
const client = new Client({name:"yitf-smoke-test",version:"0.1.0"},{capabilities:{}});
await client.connect(transport);

const expected = ["yitf_get_brand","yitf_get_platform_rules","yitf_list_content","yitf_get_content","yitf_search_content","yitf_get_posting_matrix"].sort();
const actual = (await client.listTools()).tools.map(t=>t.name).sort();
if (JSON.stringify(actual)!==JSON.stringify(expected)) throw new Error("MCP tool list mismatch");
const call = async (name,args) => client.callTool({name,arguments:args});
if (!String((await call("yitf_get_brand",{})).content?.[0]?.text).includes("YITF")) throw new Error("Brand tool failed");
const platformRules = String((await call("yitf_get_platform_rules",{})).content?.[0]?.text);\nfor (const platform of ["youtube","instagram","tiktok","facebook"]) {\n  if (!platformRules.includes(platform+" rules")) throw new Error(`Platform rules missing: ${platform}`);\n}
if (!String((await call("yitf_list_content",{area:"content"})).content?.[0]?.text).includes("sample.md")) throw new Error("List tool failed");
if (!String((await call("yitf_get_content",{path:"content/sample.md"})).content?.[0]?.text).includes("test record")) throw new Error("Get content tool failed");
if (!String((await call("yitf_search_content",{query:"test record"})).content?.[0]?.text).includes("sample.md")) throw new Error("Search tool failed");
if (!String((await call("yitf_get_posting_matrix",{format:"reel"})).content?.[0]?.text).includes("instagram")) throw new Error("Posting matrix tool failed");
let traversalBlocked = false;
try { await call("yitf_get_content",{path:"../package.json"}); } catch { traversalBlocked = true; }
if (!traversalBlocked) throw new Error("Path traversal was not blocked");
await client.close();
console.log("YITF MCP SMOKE TEST: PASS");