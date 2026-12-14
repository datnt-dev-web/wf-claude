#!/usr/bin/env node
// MCP `taskflow` giả cho các lượt chạy thử skill: cùng tên tool, tham số và dạng kết quả với
// MCP thật (taskflow-mcp-server 0.1.1), lưu việc vào một file JSON. Nhờ vậy chạy thử
// giao-viec, plan, code mà không ghi gì lên TaskFlow thật.
//
//   node taskflow-gia.mjs init <state.json> [--project <id>]   tạo dự án "Thử quy trình" và 3 thành viên
//   node taskflow-gia.mjs serve <state.json>                    chạy MCP qua stdio (dùng trong --mcp-config)
//
// Mọi lần gọi tool được ghi vào `calls` của file trạng thái, để test kiểm skill đã ghi gì.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';

const id = { type: 'integer', exclusiveMinimum: 0 };
const date = { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' };
const ids = { type: 'array', items: id, maxItems: 50 };
const obj = (properties, required = []) => ({ type: 'object', properties, required });
const taskFields = {
  title: { type: 'string', minLength: 1, maxLength: 255 },
  description: { type: 'string', maxLength: 100000 },
  assigneeIds: ids,
  deadline: date,
  startDate: date,
  statusId: id,
  priority: { type: 'string', enum: ['low', 'medium', 'high', 'urgent'] },
  estimatedHours: { type: 'number', minimum: 0, maximum: 10000 },
  sprintId: id,
  epicId: id,
};

export const TOOLS = [
  { name: 'get_me', description: 'Lấy tài khoản TaskFlow đang đăng nhập (id, tên, vai trò).', inputSchema: obj({}) },
  { name: 'list_projects', description: 'Liệt kê dự án mà tài khoản được phép xem.', inputSchema: obj({}) },
  { name: 'get_project_context', description: 'Lấy thành viên và trạng thái của một dự án.', inputSchema: obj({ projectId: id }, ['projectId']) },
  {
    name: 'list_project_tasks',
    description: 'Tìm task hiện có trong một dự án để tránh tạo trùng.',
    inputSchema: obj({ projectId: id, search: { type: 'string', maxLength: 100 }, page: { type: 'integer', minimum: 1 }, pageSize: { type: 'integer', minimum: 1, maximum: 100 } }, ['projectId']),
  },
  { name: 'get_task', description: 'Đọc đầy đủ một task theo mã (TF-<id>) hoặc id.', inputSchema: obj({ task: { anyOf: [id, { type: 'string', pattern: '^(TF-)?[1-9]\\d*$' }] } }, ['task']) },
  {
    name: 'create_task',
    description: 'Tạo một task. Kết quả có key dạng TF-<id>.',
    inputSchema: obj({ projectId: id, type: { type: 'string', enum: ['task', 'story', 'epic'] }, parentId: id, dependsOnIds: ids, ...taskFields }, ['projectId', 'title']),
  },
  { name: 'update_task', description: 'Sửa một task đã có (chỉ gửi các trường cần đổi).', inputSchema: obj({ taskId: id, ...taskFields }, ['taskId']) },
  { name: 'add_task_dependency', description: 'Task taskId phải chờ task dependsOnId xong trước.', inputSchema: obj({ taskId: id, dependsOnId: id }, ['taskId', 'dependsOnId']) },
  { name: 'list_sprints', description: 'Liệt kê sprint của một dự án.', inputSchema: obj({ projectId: id }, ['projectId']) },
  {
    name: 'create_sprint',
    description: 'Tạo sprint cho dự án.',
    inputSchema: obj({ projectId: id, name: { type: 'string', minLength: 1, maxLength: 120 }, goal: { type: 'string' }, startDate: date, endDate: date }, ['projectId', 'name']),
  },
];

export function initialState(projectId = 9999) {
  return {
    me: { id: 1, name: 'Lead thử', email: 'lead@example.invalid', role: 'leader' },
    projects: [
      {
        id: projectId,
        name: 'Thử quy trình',
        createdById: 1,
        members: [
          { id: 1, name: 'Lead thử', email: 'lead@example.invalid', role: 'leader' },
          { id: 2, name: 'Nam thử', email: 'nam@example.invalid', role: 'member' },
          { id: 3, name: 'Lan thử', email: 'lan@example.invalid', role: 'member' },
        ],
      },
    ],
    statuses: {
      [projectId]: [
        { id: 101, name: 'Cần làm', category: 'todo' },
        { id: 102, name: 'Đang làm', category: 'in_progress' },
        { id: 103, name: 'Chờ review', category: 'in_progress' },
        { id: 104, name: 'Xong', category: 'done' },
      ],
    },
    tasks: [],
    sprints: [],
    nextId: 9200,
    calls: [],
  };
}

class ToolError extends Error {}

const keyOf = (task) => `TF-${task.id}`;
const brief = (task, state) => ({ id: task.id, key: keyOf(task), title: task.title, status: statusOf(state, task) });
function statusOf(state, task) {
  return (state.statuses[task.projectId] ?? []).find((s) => s.id === task.statusId) ?? null;
}
function findTask(state, ref) {
  const n = Number(String(ref).replace(/^TF-/i, ''));
  const task = state.tasks.find((t) => t.id === n);
  if (!task) throw new ToolError(`Không tìm thấy task ${ref}`);
  return task;
}
function project(state, projectId) {
  const p = state.projects.find((x) => x.id === projectId);
  if (!p) throw new ToolError(`Không có dự án ${projectId}`);
  return p;
}
function memberName(state, task, userId) {
  return project(state, task.projectId).members.find((m) => m.id === userId)?.name ?? `#${userId}`;
}

function fullTask(state, task) {
  const p = project(state, task.projectId);
  const parent = task.parentId ? state.tasks.find((t) => t.id === task.parentId) : null;
  return {
    id: task.id,
    key: keyOf(task),
    project: { id: p.id, name: p.name },
    title: task.title,
    description: task.description ?? null,
    type: task.type,
    priority: task.priority,
    status: statusOf(state, task),
    assignees: task.assigneeIds.map((uid) => ({ id: uid, name: memberName(state, task, uid) })),
    creator: { id: state.me.id, name: state.me.name },
    startDate: task.startDate ?? null,
    deadline: task.deadline ?? null,
    estimatedHours: task.estimatedHours ?? null,
    sprint: task.sprintId ? state.sprints.find((s) => s.id === task.sprintId) ?? null : null,
    epic: null,
    parent: parent ? { id: parent.id, key: keyOf(parent), title: parent.title } : null,
    subtasks: state.tasks.filter((t) => t.parentId === task.id).map((t) => brief(t, state)),
    dependsOn: task.dependsOn.map((d) => brief(findTask(state, d), state)),
    blocking: state.tasks.filter((t) => t.dependsOn.includes(task.id)).map((t) => brief(t, state)),
    comments: [],
    attachments: [],
  };
}

const TASK_FIELDS = Object.keys(taskFields);

const handlers = {
  get_me: (state) => state.me,
  list_projects: (state) => state.projects.map(({ id: pid, name, createdById }) => ({ id: pid, name, createdById })),
  get_project_context: (state, { projectId }) => ({ project: project(state, projectId), statuses: state.statuses[projectId] ?? [] }),
  list_project_tasks: (state, { projectId, search, page = 1, pageSize = 50 }) => {
    project(state, projectId);
    const needle = (search ?? '').toLowerCase();
    const all = state.tasks
      .filter((t) => t.projectId === projectId && t.title.toLowerCase().includes(needle))
      .sort((a, b) => b.id - a.id);
    const items = all.slice((page - 1) * pageSize, page * pageSize).map((t) => ({
      id: t.id,
      key: keyOf(t),
      title: t.title,
      type: t.type,
      parentId: t.parentId,
      statusId: t.statusId,
      assigneeIds: t.assigneeIds,
      deadline: t.deadline ?? null,
    }));
    return { total: all.length, page, totalPages: Math.max(1, Math.ceil(all.length / pageSize)), items };
  },
  get_task: (state, { task }) => fullTask(state, findTask(state, task)),
  create_task: (state, args) => {
    const p = project(state, args.projectId);
    if (args.parentId) findTask(state, args.parentId);
    const firstTodo = (state.statuses[p.id] ?? []).find((s) => s.category === 'todo');
    for (const dep of args.dependsOnIds ?? []) findTask(state, dep);
    const task = {
      ...Object.fromEntries(TASK_FIELDS.filter((f) => args[f] !== undefined).map((f) => [f, args[f]])),
      id: state.nextId++,
      projectId: p.id,
      type: args.type ?? 'task',
      priority: args.priority ?? 'medium',
      parentId: args.parentId ?? null,
      statusId: args.statusId ?? firstTodo?.id ?? null,
      assigneeIds: args.assigneeIds ?? [],
      dependsOn: [...(args.dependsOnIds ?? [])],
    };
    state.tasks.push(task);
    return fullTask(state, task);
  },
  update_task: (state, args) => {
    const task = findTask(state, args.taskId);
    for (const field of TASK_FIELDS) if (args[field] !== undefined) task[field] = args[field];
    return fullTask(state, task);
  },
  add_task_dependency: (state, { taskId, dependsOnId }) => {
    const task = findTask(state, taskId);
    findTask(state, dependsOnId);
    if (taskId === dependsOnId) throw new ToolError('Task không phụ thuộc chính nó');
    if (!task.dependsOn.includes(dependsOnId)) task.dependsOn.push(dependsOnId);
    return fullTask(state, task);
  },
  list_sprints: (state, { projectId }) => state.sprints.filter((s) => s.projectId === projectId),
  create_sprint: (state, args) => {
    const sprint = { id: state.nextId++, status: 'planned', ...args };
    state.sprints.push(sprint);
    return sprint;
  },
};

/** Một lần gọi tool trên file trạng thái; trả về kết quả MCP (content + isError) */
export function callTool(statePath, name, args = {}) {
  const state = JSON.parse(readFileSync(statePath, 'utf8'));
  state.calls.push({ name, args });
  let result;
  try {
    const handler = handlers[name];
    if (!handler) throw new ToolError(`Tool lạ: ${name}`);
    result = { content: [{ type: 'text', text: JSON.stringify(handler(state, args)) }] };
  } catch (error) {
    if (!(error instanceof ToolError)) throw error;
    result = { content: [{ type: 'text', text: error.message }], isError: true };
  }
  writeFileSync(statePath, JSON.stringify(state, null, 2));
  return result;
}

function serve(statePath) {
  const send = (message) => process.stdout.write(`${JSON.stringify(message)}\n`);
  const rl = createInterface({ input: process.stdin });
  rl.on('line', (line) => {
    if (!line.trim()) return;
    const msg = JSON.parse(line);
    if (msg.id === undefined) return; // thông báo (notifications/initialized…) không cần trả lời
    const reply = (result) => send({ jsonrpc: '2.0', id: msg.id, result });
    if (msg.method === 'initialize') {
      reply({ protocolVersion: msg.params?.protocolVersion ?? '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'taskflow-gia', version: '0.0.1' } });
    } else if (msg.method === 'tools/list') {
      reply({ tools: TOOLS });
    } else if (msg.method === 'tools/call') {
      reply(callTool(statePath, msg.params.name, msg.params.arguments ?? {}));
    } else if (msg.method === 'ping') {
      reply({});
    } else {
      send({ jsonrpc: '2.0', id: msg.id, error: { code: -32601, message: `Không hỗ trợ ${msg.method}` } });
    }
  });
}

function main(argv) {
  const [command, statePath, ...rest] = argv;
  if (command === 'init' && statePath) {
    const i = rest.indexOf('--project');
    writeFileSync(statePath, JSON.stringify(initialState(i === -1 ? 9999 : Number(rest[i + 1])), null, 2));
    return;
  }
  if (command === 'serve' && statePath && existsSync(statePath)) {
    serve(statePath);
    return;
  }
  process.stderr.write('Cách dùng: node taskflow-gia.mjs init <state.json> [--project <id>] | serve <state.json>\n');
  process.exitCode = 2;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));
