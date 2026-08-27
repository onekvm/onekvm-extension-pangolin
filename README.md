# OneKVM Pangolin Extension

English | [简体中文](README.zh-CN.md)

Run Pangolin Newt on this KVM. This is the site connector only; the Pangolin control plane belongs on a VPS.

> **Build note:** Release packages are built by the OpenEmbedded recipes in
> `onekvm-distro`; this repository does not provide a standalone release build.

## Install and enable

```sh
onekvm-plugin-manager enable pangolin
onekvm-plugin-manager disable pangolin
```

## License

GNU General Public License v3.0, see [`LICENSE`](LICENSE). Upstream binaries
keep their own licenses.
