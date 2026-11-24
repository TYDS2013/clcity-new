@echo off
setlocal enabledelayedexpansion
:: 使用 936 (GBK) 编码以完美兼容中文控制台
chcp 936 >nul
title 翠林城 - 网站内容自动更新工具

if not exist "post" mkdir post
if not exist "img" mkdir img
if not exist "gallery" mkdir gallery

for /f "tokens=2 delims==" %%a in ('wmic OS Get localdatetime /value') do set "dt=%%a"
set "YYYY=%dt:~0,4%"
set "MM=%dt:~4,2%"
set "DD=%dt:~6,2%"
set "HH=%dt:~8,2%"
set "Min=%dt:~10,2%"
set "TODAY=%YYYY%-%MM%-%DD%"
set "NOW=%YYYY%-%MM%-%DD% %HH%:%Min%"

:Menu
cls
echo ===================================================
echo           翠林城 - 网站内容自动更新工具
echo ===================================================
echo 当前日期: %NOW%
echo.
echo [1] 拖入已有 MD 文件
echo [2] 新建 MD 文件
echo [3] 导入轮播图
echo [4] 删除管理 - 文章/轮播图/图库
echo [5] 仅更新 JSON 中的"上次更新时间"
echo [6] 一键部署到 GitHub Pages (推送到 clcity-new)
echo [7] 退出
echo.
set "choice="
set /p choice="请输入数字 1-7: "
set "choice=%choice: =%"

if "%choice%"=="1" goto :AddExistingPost
if "%choice%"=="2" goto :CreateNewPost
if "%choice%"=="3" goto :AddSlide
if "%choice%"=="4" goto :DeleteMenu
if "%choice%"=="5" goto :UpdateTimeOnly
if "%choice%"=="6" goto :DeployGithub
if "%choice%"=="7" exit
goto :Menu

:: ==========================================
:: 6. 一键部署到 GitHub Pages
:: ==========================================
:DeployGithub
cls
echo.
echo ============== 一键部署到 GitHub Pages ==============
echo 目标仓库: https://github.com/TYDS2013/clcity-new.git
echo.

:: 检查 Git 环境
git --version >nul 2>&1
if errorlevel 1 (
    echo [错误] 未检测到 Git 环境，请先安装 Git 并配置环境变量。
    pause
    goto :Menu
)

:: 配置专属 Git 账号（静默执行，不覆盖已有同名配置）
git config --global user.email "13417161603@163.com"
git config --global user.name "TYDS2013"

:: 检查并初始化本地仓库
if not exist ".git" (
    echo [提示] 未发现 .git 文件夹，正在初始化...
    git init
    git branch -M main
    git remote add origin https://github.com/TYDS2013/clcity-new.git
) else (
    :: 确保远程仓库地址正确
    git remote set-url origin https://github.com/TYDS2013/clcity-new.git
)

echo.
echo [1/3] 正在添加更改的文件...
git add .

echo [2/3] 正在提交更新 (Commit)...
:: 使用动态时间作为 commit message
git commit -m "自动部署更新: %NOW%"

if errorlevel 1 (
    echo [提示] 没有检测到文件修改，或提交失败。尝试直接推送...
)

echo [3/3] 正在推送到 GitHub (Push)...
echo 提示: 如果弹出登录窗口，请按提示输入您的 GitHub 账号和 Token。
echo.
:: 按照您的备忘要求，临时关闭 SSL 验证防断流
git config --global http.sslVerify false
git push -f origin main
git config --global http.sslVerify true

if errorlevel 1 (
    echo.
    echo [错误] 推送失败，请检查网络连接或授权是否成功！
) else (
    echo.
    echo [成功] 网站已成功部署到 GitHub Pages！
    echo 请稍等 1-2 分钟后，访问您的线上网址查看效果。
)
pause
goto :Menu

:: ==========================================
:: 4. 删除管理菜单
:: ==========================================
:DeleteMenu
cls
echo.
echo ============== 删除管理 ==============
echo [1] 删除文章
echo [2] 删除轮播图
echo [3] 删除图库相册
echo [4] 返回主菜单
echo.
set "delchoice="
set /p delchoice="请选择 1-4: "
set "delchoice=%delchoice: =%"

if "%delchoice%"=="1" goto :DelArticle
if "%delchoice%"=="2" goto :DelSlide
if "%delchoice%"=="3" goto :DelGallery
if "%delchoice%"=="4" goto :Menu
goto :DeleteMenu

:: ------------------------------------------
:: 4.1 删除文章
:: ------------------------------------------
:DelArticle
cls
echo.
echo ============== 删除文章 ==============
set "delfile="
set /p delfile="请输入要删除的文章文件名 如 test.md: "
set "delfile=%delfile: =%"
if "%delfile%"=="" goto :DeleteMenu
if not "%delfile:~-3%"==".md" set "delfile=%delfile%.md"

if not exist "post\%delfile%" (
    echo [错误] 找不到文章 post\%delfile%
    pause
    goto :DeleteMenu
)

set "confirm="
set /p confirm="确定要删除 %delfile% 及其关联数据吗 Y/N: "
set "confirm=%confirm: =%"
if /i not "%confirm%"=="Y" goto :DeleteMenu

echo 正在删除 Markdown 文件...
del "post\%delfile%"

set "imgDirName=%delfile:~0,-3%"
if exist "img\%imgDirName%" (
    set "delimg="
    set /p delimg="检测到文件夹 img\%imgDirName% 是否一并删除 Y/N: "
    set "delimg=%delimg: =%"
    if /i "!delimg!"=="Y" (
        rmdir /s /q "img\%imgDirName%"
        echo [成功] 已删除图片文件夹
    )
)

echo 正在更新 posts.json...
set "env_delfile=%delfile%"
powershell -NoProfile -Command ^
  "$json = Get-Content 'post/posts.json' -Raw -Encoding UTF8 | ConvertFrom-Json;" ^
  "$json.posts = @($json.posts | Where-Object { $_ -ne $env:env_delfile });" ^
  "$json | Add-Member -MemberType NoteProperty -Name 'lastUpdated' -Value '%TODAY%' -Force;" ^
  "$json | ConvertTo-Json -Depth 10 | Set-Content 'post/posts.json' -Encoding UTF8"
echo [成功] 文章已从 JSON 中移除
pause
goto :DeleteMenu

:: ------------------------------------------
:: 4.2 删除轮播图
:: ------------------------------------------
:DelSlide
cls
echo.
echo ============== 删除轮播图 ==============
set "delimgname="
set /p delimgname="请输入要删除的轮播图片名称 如 slide1.png: "
set "delimgname=%delimgname: =%"
if "%delimgname%"=="" goto :DeleteMenu

set "actualImg=%delimgname:img/=%"
set "targetPath=img\%actualImg%"

if exist "%targetPath%" (
    del "%targetPath%"
    echo [成功] 已删除图片文件 %targetPath%
) else (
    echo [警告] 未找到图片 %targetPath%，将清理 JSON 数据
)

echo 正在更新 posts.json...
set "env_delimgname=img/%actualImg%"
powershell -NoProfile -Command ^
  "$json = Get-Content 'post/posts.json' -Raw -Encoding UTF8 | ConvertFrom-Json;" ^
  "$json.slides = @($json.slides | Where-Object { $_.image -ne $env:env_delimgname });" ^
  "$json | Add-Member -MemberType NoteProperty -Name 'lastUpdated' -Value '%TODAY%' -Force;" ^
  "$json | ConvertTo-Json -Depth 10 | Set-Content 'post/posts.json' -Encoding UTF8"
echo [成功] 轮播图已从 JSON 中移除
pause
goto :DeleteMenu

:: ------------------------------------------
:: 4.3 删除图库相册
:: ------------------------------------------
:DelGallery
cls
echo.
echo ============== 删除图库相册 ==============
set "delalbum="
set /p delalbum="请输入要删除的相册名称 如 test: "
set "delalbum=%delalbum: =%"
if "%delalbum%"=="" goto :DeleteMenu

set "albumPath=gallery\%delalbum%"
if exist "%albumPath%" (
    set "confirm="
    set /p confirm="确定要删除文件夹 %albumPath% 吗 Y/N: "
    set "confirm=%confirm: =%"
    if /i "!confirm!"=="Y" (
        rmdir /s /q "%albumPath%"
        echo [成功] 已删除相册文件夹
    )
) else (
    echo [警告] 未找到文件夹 %albumPath%，将清理 JSON 数据
)

echo 正在更新 gallery.json...
set "env_delalbum=%delalbum%"
powershell -NoProfile -Command ^
  "$json = Get-Content 'gallery/gallery.json' -Raw -Encoding UTF8 | ConvertFrom-Json;" ^
  "$json.albums = @($json.albums | Where-Object { $_.folder -ne $env:env_delalbum });" ^
  "$json | ConvertTo-Json -Depth 10 | Set-Content 'gallery/gallery.json' -Encoding UTF8"
echo [成功] 相册已从 gallery.json 中移除
pause
goto :DeleteMenu

:: ==========================================
:: 1. 拖入已有 MD 文件
:: ==========================================
:AddExistingPost
cls
echo.
echo ============== 导入已有 Markdown 文件 ==============
set "postfile="
set /p postfile="请将 .md 文件拖入此处并按回车: "
set postfile=%postfile:"=%
if not exist "%postfile%" (
    echo [错误] 找不到该文件 按任意键返回
    pause >nul
    goto :Menu
)

for %%F in ("%postfile%") do set "filename=%%~nxF"
echo.
echo 原文件名为: !filename!
set "in_editname="
set /p in_editname="如需修改文件名 请在此输入 留空保留原名: "
set "in_editname=%in_editname: =%"
if not "%in_editname%"=="" set "filename=%in_editname%"
if not "%filename:~-3%"==".md" set "filename=%filename%.md"

set "imgDirName=%filename:~0,-3%"
set "imgDirPath=img\%imgDirName%"

echo.
echo 是否建专属图片文件夹 img\%imgDirName% 
set "in_createimg="
set /p in_createimg="Y/N 默认 Y: "
set "in_createimg=%in_createimg: =%"
if /i "%in_createimg%"=="N" goto :SkipCoverPost

set "hasImgDir=1"
if not exist "!imgDirPath!" mkdir "!imgDirPath!"
echo.
echo 请将 封面图 拖入此处并按回车 留空跳过: 
set "in_coverfile="
set /p in_coverfile=""
if "%in_coverfile%"=="" goto :SkipCoverPost
set "in_coverfile=%in_coverfile:"=%"
for %%F in ("%in_coverfile%") do set "ext=%%~xF"
if "%ext%"=="" set "ext=.png"
copy "%in_coverfile%" "!imgDirPath!\cover!ext!" /Y >nul
set "coverPath=../img/!imgDirName!/cover!ext!"
echo [成功] 封面图已保存至 !imgDirPath!
goto :PostMetaInput

:SkipCoverPost
set "hasImgDir=0"
set "coverPath="

:PostMetaInput
echo.
echo 请填写 Front Matter 信息 留空默认:
set "in_title="
set /p in_title="1. 标题: "
set "in_category="
set /p in_category="2. 分类 默认要闻: "
if "!in_category!"=="" set "in_category=要闻"
set "in_author="
set /p in_author="3. 作者: "
set "in_summary="
set /p in_summary="4. 摘要: "
if "!coverPath!"=="" set /p in_cover="5. 封面路径: "
if not "!coverPath!"=="" set "in_cover=!coverPath!"

set "in_date=%TODAY%"
set "in_userdate="
set /p in_userdate="6. 日期 直接回车默认 %TODAY%: "
if not "!in_userdate!"=="" set "in_date=!in_userdate!"

copy "%postfile%" "post\!filename!" /Y >nul

echo 正在处理文件头信息...
set "targetPath=post/!filename!"
powershell -NoProfile -Command ^
  "$f = $env:targetPath;" ^
  "$yaml = \"---`ntitle: $env:in_title`ndate: $env:in_date`ncategory: $env:in_category`nauthor: $env:in_author`nsummary: $env:in_summary`ncover: $env:in_cover`n---`n`n\";" ^
  "$c = Get-Content -Path $f -Raw -Encoding UTF8;" ^
  "if ($c -match '^---[\s\S]*?---') { $c = $c -replace '^---[\s\S]*?---', $yaml } else { $c = $yaml + $c }" ^
  "Set-Content -Path $f -Value $c -Encoding UTF8"

call :UpdatePostsJson "!filename!"

echo.
echo [成功] 文章已导入 更新时间 %TODAY%
pause
goto :Menu

:: ==========================================
:: 2. 新建 MD 文件
:: ==========================================
:CreateNewPost
cls
echo.
echo ============== 新建 Markdown 文件 ==============
set "filename="
set /p filename="请输入文章文件名 如 test 自动补全 md: "
set "filename=%filename: =%"
if "!filename!"=="" goto :Menu
if not "!filename:~-3!"==".md" set "filename=!filename!.md"
set "targetPath=post/!filename!"
set "imgDirName=!filename:~0,-3!"
set "imgDirPath=img\!imgDirName!"

if exist "post\!filename!" (
    echo [警告] 该文件已存在 按任意键覆盖
    pause >nul
)

if not exist "!imgDirPath!" mkdir "!imgDirPath!"
set "hasImgDir=1"
echo.
echo 请将 封面图 拖入此处并按回车 留空跳过: 
set "in_coverfile="
set /p in_coverfile=""
if "!in_coverfile!"=="" goto :NewPostNoCover
set "in_coverfile=!in_coverfile:"=!"
for %%F in ("!in_coverfile!") do set "ext=%%~xF"
if "!ext!"=="" set "ext=.png"
copy "!in_coverfile!" "!imgDirPath!\cover!ext!" /Y >nul
set "coverPath=../img/!imgDirName!/cover!ext!"
echo [成功] 封面图已保存至 !imgDirPath!
goto :NewPostMetaInput

:NewPostNoCover
set "coverPath="

:NewPostMetaInput
echo.
echo 请填写 Front Matter 信息 留空默认:
set "in_title="
set /p in_title="1. 标题: "
set "in_category="
set /p in_category="2. 分类 默认要闻: "
if "!in_category!"=="" set "in_category=要闻"
set "in_author="
set /p in_author="3. 作者: "
set "in_summary="
set /p in_summary="4. 摘要: "
if "!coverPath!"=="" set /p in_cover="5. 封面路径: "
if not "!coverPath!"=="" set "in_cover=!coverPath!"

set "in_date=%TODAY%"
set "in_userdate="
set /p in_userdate="6. 日期 直接回车默认 %TODAY%: "
if not "!in_userdate!"=="" set "in_date=!in_userdate!"

echo 正在生成文件...
powershell -NoProfile -Command ^
  "$yaml = \"---`ntitle: $env:in_title`ndate: $env:in_date`ncategory: $env:in_category`nauthor: $env:in_author`nsummary: $env:in_summary`ncover: $env:in_cover`n---`n`n在此处开始编写正文内容...\";" ^
  "Set-Content -Path $env:targetPath -Value $yaml -Encoding UTF8"

call :UpdatePostsJson "!filename!"
echo.
echo [成功] 新文章已创建 更新时间 %TODAY%
pause
goto :Menu

:: ==========================================
:: 3. 导入轮播图
:: ==========================================
:AddSlide
cls
echo.
echo ============== 导入轮播图 ==============
set "imgfile="
set /p imgfile="请将 图片文件 拖入此处并按回车: "
set imgfile=%imgfile:"=%
if not exist "%imgfile%" (
    echo [错误] 找不到该文件
    pause
    goto :Menu
)
for %%F in ("%imgfile%") do set "imgname=%%~nxF"
echo 原图片名: !imgname!
set "newimgname="
set /p newimgname="如需重命名图片 请输入新名称 含后缀: "
set "newimgname=%newimgname: =%"
if not "%newimgname%"=="" set "imgname=%newimgname%"

echo 正在复制图片到 img 文件夹...
copy "%imgfile%" "img\!imgname!" /Y >nul

echo.
set "slidetitle="
set /p slidetitle="请输入这张轮播图的标题: "
echo.
echo 是否勾连文章 直接回车默认 N
set "in_isarticle="
set /p in_isarticle="请输入 Y 或 N: "
set "in_isarticle=%in_isarticle: =%"

if /i "%in_isarticle%"=="Y" goto :SlideLinkArticle
goto :SlideLinkCustom

:SlideLinkArticle
set "target_post="
set /p target_post="请输入文章文件名 如 example.md: "
set "target_post=%target_post: =%"
set "slidlink=pages/article.html?post=%target_post%"
goto :SlideJsonUpdate

:SlideLinkCustom
set "slidlink="
set /p slidlink="请输入跳转链接 如 pages/news.html 默认 #: "
if "%slidlink%"=="" set "slidlink=#"

:SlideJsonUpdate
echo 正在更新 posts.json...
set "env_imgname=!imgname!"
set "env_slidetitle=!slidetitle!"
set "env_slidlink=!slidlink!"
powershell -NoProfile -Command ^
  "$json = Get-Content 'post/posts.json' -Raw -Encoding UTF8 | ConvertFrom-Json;" ^
  "$newSlide = [PSCustomObject]@{ image = 'img/' + $env:env_imgname; title = $env:env_slidetitle; link = $env:env_slidlink };" ^
  "$json.slides += $newSlide;" ^
  "$json | Add-Member -MemberType NoteProperty -Name 'lastUpdated' -Value '%TODAY%' -Force;" ^
  "$json | ConvertTo-Json -Depth 10 | Set-Content 'post/posts.json' -Encoding UTF8"

echo [成功] 轮播图已导入
pause
goto :Menu

:: ==========================================
:: 5. 仅更新时间
:: ==========================================
:UpdateTimeOnly
powershell -NoProfile -Command ^
  "$json = Get-Content 'post/posts.json' -Raw -Encoding UTF8 | ConvertFrom-Json;" ^
  "$json | Add-Member -MemberType NoteProperty -Name 'lastUpdated' -Value '%TODAY%' -Force;" ^
  "$json | ConvertTo-Json -Depth 10 | Set-Content 'post/posts.json' -Encoding UTF8"
echo [成功] JSON 中的 lastUpdated 已更新为 %TODAY%
pause
goto :Menu

:: ==========================================
:: 公共子程序
:: ==========================================
:UpdatePostsJson
set "targetFile=%~1"
powershell -NoProfile -Command ^
  "$json = Get-Content 'post/posts.json' -Raw -Encoding UTF8 | ConvertFrom-Json;" ^
  "if ($json.posts -notcontains $env:targetFile) { $json.posts += $env:targetFile };" ^
  "$json | Add-Member -MemberType NoteProperty -Name 'lastUpdated' -Value '%TODAY%' -Force;" ^
  "$json | ConvertTo-Json -Depth 10 | Set-Content 'post/posts.json' -Encoding UTF8"
goto :EOF