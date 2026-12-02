import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { mkdtemp, mkdir, writeFile, symlink, rm, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const schema = JSON.parse(await readFile(new URL("./schemas/content-record.schema.json", import.meta.url), "utf8"));
if (!schema.required.includes("content_id") || !schema.required.includes("platforms")) throw new Error("Content schema required fields missing");
const schemaPlatforms = Object.keys(schema.properties.platforms.properties).sort();
if (JSON.stringify(schemaPlatforms) !== JSON.stringify(["facebook","instagram","tiktok","youtube"])) throw new Error("Content schema platform set mismatch");

const root = await mkdtemp(path.join(tmpdir(), "yitf-"));
const outside = await mkdtemp(path.join(tmpdir(), "yitf-outside-"));
try {
  for (const dir of ["content","captions","hashtags","analytics","rules"]) await mkdir(path.join(root, dir), { recursive: true });
  for (const platform of ["youtube","instagram","tiktok","facebook"]) await writeFile(path.join(root, "rules", platform + ".md"), `# ${platform} rules\nRule file for ${platform}.`);
  await writeFile(path.join(root, "content", "sample.md"), "# Sample\nYITF test record.");
  await writeFile(path.join(root, "content", "private.json"), JSON.stringify({ token: "not-for-reading" }));
  await writeFile(path.join(outside, "secret.md"), "outside secret");
  await symlink(outside, path.join(root, "content", "escape"), "dir");
  const transport = new StdioClientTransport({ command: process.execPath, args: [path.resolve("server.mjs")], env: { ...process.env, YITF_ROOT: root } });
  const client = new Client({ name: "yitf-smoke-test", version: "0.1.0" }, { capabilities: {} });
  await client.connect(transport);
  try {
    const expected = ["yitf_get_brand","yitf_get_platform_rules","yitf_list_content","yitf_get_content","yitf_search_content","yitf_get_posting_matrix"].sort();
    const actual = (await client.listTools()).tools.map(t => t.name).sort();
    if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error("MCP tool list mismatch");
    const call = async (name, args) => client.callTool({ name, arguments: args });
    if (!String((await call("yitf_get_brand", {})).content?.[0]?.text).includes("YITF")) throw new Error("Brand tool failed");
    const rules = String((await call("yitf_get_platform_rules", {})).content?.[0]?.text);
    for (const platform of ["youtube","instagram","tiktok","facebook"]) if (!rules.includes(platform + " rules")) throw new Error("Platform rules missing: " + platform);
    if (!String((await call("yitf_list_content", { area: "content" })).content?.[0]?.text).includes("sample.md")) throw new Error("List tool failed");
    if (!String((await call("yitf_get_content", { path: "content/sample.md" })).content?.[0]?.text).includes("test record")) throw new Error("Get content tool failed");
    if (!String((await call("yitf_search_content", { query: "test record" })).content?.[0]?.text).includes("sample.md")) throw new Error("Search tool failed");
    if (!String((await call("yitf_get_posting_matrix", { format: "reel" })).content?.[0]?.text).includes("instagram")) throw new Error("Posting matrix tool failed");
    if (!(await call("yitf_get_content", { path: "../package.json" })).isError) throw new Error("Path traversal was not blocked");
    if (!(await call("yitf_get_content", { path: "content/escape/secret.md" })).isError) throw new Error("Symlink escape was not blocked");
    if (!(await call("yitf_get_content", { path: "content/private.json" })).isError) throw new Error("Non-Markdown file read was not blocked");
    console.log("YITF MCP SMOKE TEST: PASS");
  } finally { await client.close(); }
} finally { await rm(root, { recursive: true, force: true }); await rm(outside, { recursive: true, force: true }); }
