# 给 Antigravity：把角色模型推到私有仓库

**目标**：把这台电脑上「lds间章角色模型」文件夹里的模型，推到用户自己的一个 **私有** GitHub 仓库。
**不要推到 `ShadowLee_It-s-MyGO-`**：那是公开仓库，推上去等于替作者二次分发模型，而且删掉以后历史里也还在。

## 1. 整理文件夹

「lds间章角色模型」里每个角色一个子文件夹，用英文名：

```
lds间章角色模型/
├── rinco/      秋凛子
├── kaoru/      海月薰（可选，Claude 那边已经有了）
└── lds/        露蒂丝（可选，Claude 那边已经有了）
```

- 每个角色把 **整个模型包** 放进去：模型文件（`.pmx` / `.fbx` / `.vrm` / `.glb`）、全部贴图、以及作者的 **readme / 使用条款**。条款必须带上。
- 不要改作者的文件名，不要改模型内容。
- 视频、工程文件、渲染图不用放。

## 2. 处理超过 100 MB 的文件

GitHub 不收单个超过 100 MB 的文件。先查有没有（在「lds间章角色模型」里打开终端）：

macOS / Linux：

```bash
find . -type f -size +95M -not -path "./.git/*"
```

Windows PowerShell：

```powershell
Get-ChildItem -Recurse -File | Where-Object { $_.Length -gt 95MB } | Select-Object FullName, Length
```

如果有，用 7-Zip 把那个角色的整个文件夹分卷，每卷 90 MB，然后只留分卷，不提交原来的大文件：

```bash
7z a -v90m rinco.7z rinco
```

得到 `rinco.7z.001`、`rinco.7z.002`……再把原来的 `rinco/` 写进 `.gitignore`：

```bash
echo "rinco/" >> .gitignore
```

## 3. 建私有仓库并推送

需要先登录过 GitHub CLI（没登录就运行 `gh auth login`）。在「lds间章角色模型」里依次运行：

```bash
git init -b main
```

```bash
git add -A
```

```bash
git commit -m "间章角色模型"
```

```bash
gh repo create shadowlee-models --private --source . --push
```

## 4. 推完检查

这条必须输出 `PRIVATE`，不是的话马上告诉用户：

```bash
gh repo view --json visibility --jq .visibility
```

然后把仓库的完整名字（`用户名/shadowlee-models`）交给用户，由用户发给 Claude。

## 不要做的事

- 不要把模型复制进 `ShadowLee_It-s-MyGO-` 再提交。
- 不要把私有仓库改成公开，不要生成公开下载链接。
- 不要对 `ShadowLee_It-s-MyGO-` 做强推、改历史。
