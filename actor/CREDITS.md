# 素材与依赖

本项目来自用户在 Claude 中创作并导出的「雨夜便利店」最新版，导出日期为 2026-10-13。场景、角色样式、动作与贴图保留自该导出包。

## Three.js

Three.js 0.147.0 及其 examples 脚本使用 MIT 许可证，许可证全文见 `vendor/three/LICENSE`。
上游：https://github.com/mrdoob/three.js/tree/r147

## 角色与动画

原始导出源代码标注如下，随迁移保留：

- 基础模型：VRoid sample avatar，© pixiv Inc.；源代码注明 VRM Public License 1.0，允许修改。脸部、头发、帽子和服装在原项目中修改。
- 动作：Microsoft Rocketbox mocap，源代码注明 MIT；在原项目中经过骨骼重定向。

导出包没有提供具体基础模型名称或单独的模型授权文件。以上为原项目的来源说明，不代表对第三方素材授予新的许可；第三方素材仍受各自的原授权约束。

## Motion03 行走手臂
本目录角色为用户的 11.vrm，上文样例模型信息仅指参考库。
The 100STYLE Dataset – Ian Mason (https://www.ianxmason.com/100style/), Neutral_FW.bvh. CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ . Changes: selected 18 cycles, filtered, phase-aligned, blended arm motion, corrected clothing clearance. See Motion03 README.

## Motion05 Run
The 100STYLE Dataset – Ian Mason, https://www.ianxmason.com/100style/ , CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ . Rushed_FR.bvh, adapted excerpt, retargeted, retimed, mirrored blending, foot IK, hand and clothing adjustments. See Motion05 README.

## Motion06
当前角色来自用户的 11.vrm。沿用 Motion05 骨骼、动作和贴图。恢复并调整 VRM 1.0 MToon 材质与头发弹簧链，保留原 VRM 元数据。仅供本地测试。
@pixiv/three-vrm 3.4.2 · pixiv Inc. · MIT · https://github.com/pixiv/three-vrm
本地 vrm.js 使用校园已有的 THREE 实例。完整许可见 LICENSE-three-vrm.txt，亦嵌入离线 HTML。
