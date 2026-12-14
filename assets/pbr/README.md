# 静湖漫步 · 花溪｜第一阶段材质

纹理来自 [Poly Haven](https://polyhaven.com/license)，均按 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 发布。下表授权范围仅涉及列出的五组素材。原始文件链接、MD5 与发布文件 SHA-256 见 [sources.json](sources.json)。

| 用途 | 来源 | 作者 | 默认重复宽度 |
|---|---|---|---|
| 浅灰主路、广场接驳及支路 | [Concrete Pavement](https://polyhaven.com/a/concrete_pavement) | Charlotte Baglioni | 2.52 m |
| 上下层平台深色小砖 | [Pavement 04](https://polyhaven.com/a/pavement_04) | Jan Burghardt | 2.2 m |
| 天然石台阶、网格、路缘与挡墙 | [Rock 01](https://polyhaven.com/a/rock_01) | Rob Tuytel | 1.5 m |
| 标志墙棕灰石板 | [Rock Surface](https://polyhaven.com/a/rock_surface) | Amal Kumar | 2 m |
| 建筑墙面与立柱 | [White Plaster 02](https://polyhaven.com/a/white_plaster_02) | Rob Tuytel | 1.25 m |

原始文件采用 1K JPG。按校园照片调节 Diffuse 的明度、饱和度和冷暖，导出 1024² sRGB WebP。OpenGL 切线空间法线为 1024²。ARM 为 512²，红通道存 AO，绿通道存粗糙度，蓝通道金属度用于源数据留存。法线及 ARM 按线性数据读取。建筑玻璃和排水沟采用独立的物理材质参数。未使用位移贴图。
