import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';

const SCRIPT = 'tests/fixture/taskflow-gia.mjs';

function init() {
  const state = join(mkdtempSync(join(tmpdir(), 'tf-gia-')), 'state.json');
  assert.equal(spawnSync('node', [SCRIPT, 'init', state, '--project', '9999']).status, 0);
  return state;
}

/** Mở MCP giả, gửi lần lượt các yêu cầu JSON-RPC, trả về kết quả theo thứ tự */
async function session(state, requests) {
  const child = spawn('node', [SCRIPT, 'serve', state]);
  const lines = createInterface({ input: child.stdout });
  const replies = [];
  const done = new Promise((resolve) => {
    lines.on('line', (line) => {
      replies.push(JSON.parse(line));
      if (replies.length === requests.filter((r) => r.id !== undefined).length) resolve();
    });
  });
  for (const r of requests) child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', ...r })}\n`);
  await done;
  child.kill();
  return replies;
}

const call = (id, name, args) => ({ id, method: 'tools/call', params: { name, arguments: args } });
const payload = (reply) => JSON.parse(reply.result.content[0].text);

test('MCP taskflow giả: bắt tay, liệt kê tool cùng tên với MCP thật', async () => {
  const [hello, list] = await session(init(), [
    { id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '0' } } },
    { method: 'notifications/initialized' },
    { id: 2, method: 'tools/list' },
  ]);
  assert.equal(hello.result.serverInfo.name, 'taskflow-gia');
  assert.deepEqual(
    list.result.tools.map((t) => t.name).sort(),
    ['add_task_dependency', 'create_sprint', 'create_task', 'get_me', 'get_project_context', 'get_task', 'list_project_tasks', 'list_projects', 'list_sprints', 'update_task'],
  );
});

test('MCP taskflow giả: tạo story và task con, tìm, đọc, sửa, thêm phụ thuộc; ghi lại mọi lần gọi', async () => {
  const state = init();
  const replies = await session(state, [
    call(1, 'create_task', { projectId: 9999, type: 'story', title: 'CN-02 · Đặt phòng theo giờ', description: 'Spec: docs/chuc-nang/CN-02-dat-phong/spec.md', assigneeIds: [2] }),
    call(2, 'create_task', { projectId: 9999, parentId: 9200, title: 'CN-02 · P1 · Đặt phòng', assigneeIds: [2] }),
    call(3, 'list_project_tasks', { projectId: 9999, search: 'cn-02 · ' }),
    call(4, 'get_task', { task: 'TF-9200' }),
    call(5, 'update_task', { taskId: 9201, statusId: 104 }),
    call(6, 'add_task_dependency', { taskId: 9200, dependsOnId: 9201 }),
    call(7, 'get_task', { task: 'TF-1' }),
  ]);
  assert.equal(payload(replies[0]).key, 'TF-9200');
  assert.equal(payload(replies[0]).status.category, 'todo');
  assert.equal(payload(replies[1]).parent.key, 'TF-9200');
  assert.deepEqual(payload(replies[2]).items.map((t) => t.key), ['TF-9201', 'TF-9200']);
  const story = payload(replies[3]);
  assert.equal(story.description, 'Spec: docs/chuc-nang/CN-02-dat-phong/spec.md');
  assert.deepEqual(story.assignees, [{ id: 2, name: 'Nam thử' }]);
  assert.deepEqual(story.subtasks.map((t) => t.key), ['TF-9201']);
  assert.equal(payload(replies[4]).status.category, 'done');
  assert.deepEqual(payload(replies[5]).dependsOn.map((t) => t.key), ['TF-9201']);
  assert.equal(replies[6].result.isError, true);

  const saved = JSON.parse(readFileSync(state, 'utf8'));
  assert.deepEqual(saved.calls.map((c) => c.name), ['create_task', 'create_task', 'list_project_tasks', 'get_task', 'update_task', 'add_task_dependency', 'get_task']);
  assert.equal(saved.tasks.length, 2);
});
