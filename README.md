# Kate 私房菜

一个私家菜馆风格的美食相册网站：菜品按类别（凉菜、热菜、河鲜海味、汤羹、面饭、点心、甜品、西餐）陈列，点开任意一道菜就能看到大图和菜谱。

纯静态网页，不需要数据库，可以直接用 GitHub Pages 免费发布。

## 文件在哪里

| 位置 | 内容 |
| --- | --- |
| `data/menu.json` | 店名、分类，以及每道菜的名字、分类、照片、一句话介绍 |
| `recipes/<菜品id>.md` | 每道菜的菜谱，一道菜一个文件 |
| `images/` | 网页用的照片（已压缩、已去掉拍摄地点等信息） |
| `tools/convert_photos.py` | 把手机照片（HEIC/JPG/PNG）批量转成网页用的 JPG |

## 怎么改菜谱

**最简单：** 网站上点开菜品，点最下面的「✎ 修改这份菜谱」，会跳到 GitHub 的编辑页面。改完点 *Commit changes*，一两分钟后网站自动更新。

**直接改文件：** 打开 `recipes/` 里对应的 `.md` 文件。格式很简单：

```markdown
## 用料
- 五花肉 600 克
- 冰糖 30 克

## 做法
1. 第一步……
2. 第二步……

## 小贴士
- 写点心得
```

`##` 开头是小标题，`-` 开头是列表，`1.` 开头是步骤。

## 怎么改菜名、换分类、加新菜

编辑 `data/menu.json`。每道菜长这样：

```json
{
  "id": "hongshaorou",
  "name": "红烧肉",
  "category": "recai",
  "images": ["img_5571.jpg"],
  "desc": "肥而不腻，入口即化，浓油赤酱"
}
```

- 改 `name` 就是改菜名；改 `category` 就是换分类（分类的 id 在文件上方的 `categories` 里）。
- `images` 可以放多张，第一张是封面。
- **加新菜：** 把照片转好放进 `images/`，在 `dishes` 里加一段，再新建 `recipes/<id>.md`。

转换新照片：

```bash
pip install pillow pillow-heif
python3 tools/convert_photos.py ~/Documents/foodAlbum images
```

## 本地预览

浏览器不允许直接双击打开的页面读取菜单文件，所以需要在本地起一个小服务器：

```bash
cd Kate-Kitchen
python3 -m http.server 8000
```

然后在浏览器打开 <http://localhost:8000>。

## 发布到网上（GitHub Pages）

仓库 Settings → Pages → Source 选 *Deploy from a branch*，分支选 `main`、目录选 `/ (root)`，保存。几分钟后网站地址会是 `https://xukate.github.io/Kate-Kitchen/`。
