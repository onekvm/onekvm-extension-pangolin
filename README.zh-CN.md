# OneKVM Pangolin 扩展

[English](README.md) | 简体中文

在这台 KVM 上运行 Pangolin Newt。只做站点连接器；Pangolin 控制面请放在 VPS 上。

> **构建说明：** 正式软件包由 `onekvm-distro` 中的 OE 配方构建；本仓库不提供
> 独立的正式构建流程。

## 安装与启用

```sh
onekvm-plugin-manager enable pangolin
onekvm-plugin-manager disable pangolin
```

## 许可证

GNU General Public License v3.0，见 [`LICENSE`](LICENSE)。随包提供的上游二进制
继续使用各自许可证。
