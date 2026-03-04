# 火锅计时器 - 自动部署指南

## 您的GitHub信息
- 用户名: wangsiyuxts
- 仓库地址: https://github.com/wangsiyuxts/hotpot-timer

## 第一步：打开PowerShell，执行以下命令

```powershell
# 进入项目目录
cd "d:\AI应用\accounting-app\hotpot-timer-enhanced"

# 添加所有文件
git add -A

# 提交
git commit -m "Initial commit"

# 设置主分支名称
git branch -M main

# 添加远程仓库
git remote add origin https://github.com/wangsiyuxts/hotpot-timer.git

# 推送到GitHub
git push -u origin main
```

## 第二步：连接Netlify自动部署

1. 打开浏览器访问: https://app.netlify.com
2. 点击 "Add new site" → "Import an existing project"
3. 选择 "GitHub"
4. 授权后选择 `hotpot-timer` 仓库
5. 配置:
   - Build command: 留空
   - Publish directory: dist-deploy
6. 点击 "Deploy site"

## 第三步：获取您的网址

部署完成后，Netlify会提供一个网址如：
https://random-name.netlify.app

您可以在 Site settings → Change site name 中修改为更易记的名称。

## 以后更新代码的流程

```powershell
cd "d:\AI应用\accounting-app\hotpot-timer-enhanced"

# 同步文件到部署目录
Copy-Item -Path "js\*" -Destination "dist-deploy\js\" -Recurse -Force
Copy-Item -Path "css\*" -Destination "dist-deploy\css\" -Recurse -Force
Copy-Item -Path "index.html" -Destination "dist-deploy\" -Force

# 提交并推送
git add -A
git commit -m "更新描述"
git push
```

推送后，Netlify会自动重新部署！
