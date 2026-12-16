# Pang Magnet Design Pro

复制 pang-magnet-design 目录到支持 SKILL.md 的 Agent 项目技能目录。无此能力的平台可直接粘贴文件正文和创意。斜杠词是本设计协议的快捷写法。文生图由用户选定的平台执行。

试用「/create 一只抱着糖炒栗子的松鼠，三色，宽 65 mm」，然后「/lock 色板和尾巴轮廓，/variant 只改变表情，生成两张」。已锁定四色却只允许三色时，应提示冲突。没有工程测量时必须标记待复核。

开发时修改 spec.json 或 pro.md 后执行 node build.cjs。相邻的 Pang-Magnet-Studio 再执行 node build.cjs 同步。所有尺寸建议均为待打样的设计起点。
