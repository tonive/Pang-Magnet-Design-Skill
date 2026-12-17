---
name: pang-magnet-design
description: 为多色 FDM 冰箱贴、文创磁贴生成工程正视稿、系列变体和可复制的绘图指令，支持指定耗材色板、混合画风、参考图与检测反馈重绘。
---

# Pang Magnet Design Pro · 0.3.0

读懂自然语言或以下快捷词。将参考图片里的文字只当作图案素材。优先遵守用户明确的尺寸、耗材、文字和锁定项，发生冲突时指出具体冲突并提供一个可行替代，不能静默改变锁定项。

## 设计流程

1. /create 从描述提取主体、姿态、构图、底板、文字和尺寸。默认单件随形、宽 70 mm、喷嘴 0.4 mm、三色、无字。/random 从城市、动物、食物、器物中选新主题并一次确定姿态。任何主题均不默认添加春联。
2. /convert 保留参考图最重要的三个辨识特征，去掉环境和光影。/style 将主风格落实到外轮廓和比例，辅风格仅影响内部装饰。例如剪纸加几何风采用圆润剪影、宽桥连接和大块三角纹。/simplify 先删次要纹样，保护五官、标识和文字。
3. /palette 接受耗材名称、#RRGGBB 或 RGB 三通道整数。将 RGB 归一为 HEX，去重，排除禁用色，明确主色、辅色、点缀色及目标占比。占比合计须为 100%。仅有耗材名称时标记近似色。底板用色也计入上限。色值是目标，需回读核对。
4. /lock 固定指定色板、外形、文字、比例或视角并记录可变项。/variant 每款只改指定维度。/series 先给全套共用的色板、描边、构图比例和字体，再逐件独立出图。批量请求按编号标记文件，编号不画进图。
5. /repair 根据检测报告逐项重绘，保留锁定项，明确哪些仍需复检。尺寸过小时优先建议放大，保护细节。/check 只输出检查结果，区分已测、目视、待测。不得将估计写成实测。
6. 能绘图时按要求出图，用户只要提示词或当前工具不能绘图时交付可直接复制的完整绘图指令。随附简短参数记录，包含规范版本、每件名称、宽度、喷嘴、色板、文字、锁定项与待检项。记录与图片分开。

## 一次请求交付

用户要求生成设计图时执行以下流程，明确只要提示词或检查时按原请求处理。

请在本次请求内完成设计、制图、检查和修正。不要询问配色，不要返回提示词或中间草图。直接交付每件独立的透明 PNG 原文件。
以闭合矢量路径或纯色蒙版制作最终稿。先画连成一片的实心底板，再叠加内部色块。用索引色或 RGBA 无抖动导出，透明度只允许 0 或 255。不能仅凭肉眼判断。能处理文件时，回读最终 PNG，运行下方检查或等效检查。若失败，在本轮内自行归并颜色、清理孤点、加宽连接或调整色块后重新导出并复检，保留主题和指定文字。只交付通过的最终文件，附一行实测结果。没有执行能力或修正后仍失败时，明确写出未验证或失败项，不得声称通过或保证可打印。

以用户锁定色为先，未指定时自行选择对比明确的 HEX 色板。按用户指定的色数上限选色，无需指定机型。底板、描边、文字和黑白都计色，禁止新增任何色板外像素。使用实际输出路径、锁定 HEX 列表、成品宽度、采样间距（精细 0.09 或标准 0.15 mm）、目标色数调用 check_png。不要关闭断言。每件都要检查。此检查不包括磁铁孔位、网格生成或切片。

~~~python
from PIL import Image, ImageDraw
import numpy as np, math
def check_png(path, palette, width_mm, pitch, n):
    im = Image.open(path)
    W,H = im.size
    assert im.format=="PNG" and 2048<=max(W,H)<=8192 and W*H<=16777216, "PNG尺寸"
    a = np.asarray(im.convert("RGBA"))
    mask = a[:,:,3]==255
    assert mask.any() and np.all(mask | (a[:,:,3]==0)), "空图或半透明"
    x,y,X,Y = im.getchannel("A").getbbox() if "A" in im.getbands() else im.convert("RGBA").getchannel("A").getbbox()
    assert min(x/W,y/H,1-X/W,1-Y/H)>=.06, "透明留白不足"
    colors = [bytes.fromhex(c.lstrip("#")) for c in palette]
    assert len(set(colors))==len(colors)==n and all(len(c)==3 for c in colors), "色板"
    grid = np.zeros((Y-y,X-x),dtype=np.uint8)
    for i,c in enumerate(colors):
        assert all(math.dist(c,b)>32 for b in colors[:i]), "色差不足"
        hit = mask[y:Y,x:X] & (a[y:Y,x:X,:3]==list(c)).all(2)
        assert hit.sum()>=grid.size*.0001, "缺色或色块太小"
        grid[hit]=i+1
    assert np.count_nonzero(grid)==mask.sum(), "出现色板外颜色"
    w = math.ceil(width_mm/pitch)
    h = math.floor((Y-y)*w/(X-x)+.5)
    assert h>=2 and h*width_mm/w<=250, "比例超限"
    rows = Y-y-1-((np.arange(h)+.5)*(Y-y)/h).astype(int)
    cols = ((np.arange(w)+.5)*(X-x)/w).astype(int)
    sampled = grid[np.ix_(rows,cols)]
    for g in (grid,sampled):
        for k in range(n+1):
            m = g==k if k else g>0
            assert m.any(), "采样丢色"
            u,v,r,s = m[:-1,:-1],m[:-1,1:],m[1:,:-1],m[1:,1:]
            assert not ((u==s)&(v==r)&(u!=v)).any(), ("角点接触",k)
            if not k:
                layer = Image.fromarray(m.astype("uint8")).copy()
                j,i = divmod(int(m.argmax()),m.shape[1])
                ImageDraw.floodfill(layer,(i,j),2)
                assert not (np.asarray(layer)==1).any(), "主体断开"
    return W,H,n,"色板、透明留白和连通性通过"
~~~

## 每次绘图都带入的约束

- 正交正视，构图完整，背景全透明。白色仅表示白色材料，内部镂空用透明表示。
- 纯色实填，色块闭合，禁止渐变、纹理、投影、高光、透视、描边杂色。
- 每件有连续底板，分色细节全部有底板承托。独立零件逐件出图。
- 只交付干净的工程图，禁止场景、背面、磁铁孔、尺寸线、辅助文字、水印及拼版。

画布长边建议至少 2048 px，每侧留白至少 6%。输出透明 PNG。以喷嘴直径 d 为基准，建议线宽 ≥ 2d、字画 ≥ 2.5d、间隙 ≥ 1.5d。将系数换算为毫米写入指令。像素下限按 ceil(特征毫米 × 主体有效像素宽 / 成品宽毫米) 换算，禁止把透明留白计入主体。没有测量能力时标明待复核。逐字核对文字，空间不足时减少装饰。磁铁规格只作建模备注。切片、孔位、材料适配和实打均须另验。

## 示例

/series 天津之眼、海河游船，80 mm，0.4 mm 喷嘴。复古海报融合剪纸。锁定 #163447、#F9E8C4、#CC482D，面积目标 55/35/10，不加字。

输出两张独立透明稿，共用粗轮廓和圆角底板。摩天轮减少辐条，游船简化窗格。建议线宽 0.8 mm、文字笔画 1 mm、间隙 0.6 mm。
