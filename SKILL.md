# llm-note-atlas-admin

用于管理 `https://llm-note.vercel.app` 的笔记目录。该 skill 面向代理或脚本，负责读取目录、查询笔记，以及通过后台管理接口增删改笔记条目。

## 可用接口

### 只读接口

- `GET /api/catalog`
  - 返回站点元信息、分组、标签和完整笔记目录。
- `GET /api/notes?q=&tag=&group=&featured=&slug=&source=`
  - 支持按关键词、标签、分组、精选状态、slug、来源过滤。
- `GET /api/stats`
  - 返回总笔记数、标签数、分组数、精选数，以及按分组 / 来源的聚合统计。
- `GET /api/health`
  - 返回当前是否连接到 Edge Config，以及管理写接口是否可用。

### 管理接口

- `POST /api/admin/notes`
  - 新增一条笔记。
- `PATCH /api/admin/notes`
  - 更新已有笔记字段。
- `DELETE /api/admin/notes`
  - 删除指定 `id` 的笔记。

## 鉴权方式

管理接口要求携带以下任一头：

- `x-admin-key: <ADMIN_API_KEY>`
- `Authorization: Bearer <ADMIN_API_KEY>`

## 数据结构

最小笔记对象：

```json
{
  "id": "note-id",
  "title": "Note Title",
  "url": "https://example.vercel.app"
}
```

完整对象示例：

```json
{
  "id": "note-id",
  "slug": "note-id",
  "title": "Note Title",
  "description": "Short summary",
  "url": "https://example.vercel.app",
  "group": "评测 / 工具",
  "tags": ["中文", "Agent", "API"],
  "featured": true,
  "updatedAt": "2026-05-14",
  "source": "manual-api"
}
```

## 常见操作模板

### 1. 读取完整目录

```bash
curl https://llm-note.vercel.app/api/catalog
```

### 2. 查询某条笔记

```bash
curl "https://llm-note.vercel.app/api/notes?slug=llm-business-knowledge-summary"
```

### 3. 新增笔记

```bash
curl -X POST https://llm-note.vercel.app/api/admin/notes \
  -H 'Content-Type: application/json' \
  -H 'x-admin-key: YOUR_ADMIN_API_KEY' \
  -d '{
    "id": "my-note",
    "slug": "my-note",
    "title": "My Note",
    "url": "https://example.vercel.app",
    "description": "Short summary",
    "group": "临时分组",
    "tags": ["Demo", "API"],
    "featured": false,
    "source": "manual-api"
  }'
```

### 4. 更新笔记

```bash
curl -X PATCH https://llm-note.vercel.app/api/admin/notes \
  -H 'Content-Type: application/json' \
  -H 'x-admin-key: YOUR_ADMIN_API_KEY' \
  -d '{
    "id": "my-note",
    "title": "My Note Updated",
    "featured": true,
    "tags": ["Demo", "Updated"]
  }'
```

### 5. 删除笔记

```bash
curl -X DELETE https://llm-note.vercel.app/api/admin/notes \
  -H 'Content-Type: application/json' \
  -H 'x-admin-key: YOUR_ADMIN_API_KEY' \
  -d '{"id": "my-note"}'
```

## 推荐代理流程

1. 先调用 `GET /api/health`，确认 `canWrite=true`
2. 读取 `GET /api/notes?slug=...` 检查是否已存在
3. 不存在则 `POST`
4. 已存在则 `PATCH`
5. 完成后再次调用 `GET /api/notes?slug=...` 进行校验

## 前端后台入口

如果不是脚本调用，也可以直接打开：

- `https://llm-note.vercel.app/admin.html`

该页面内置表单，可直接执行增删改，并查看当前目录。
