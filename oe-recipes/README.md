# OpenEmbedded layer

This layer packages the Pangolin Newt extension for OneKVM. The integrating
distro must set `ONEKVM_COMPONENT_SRCREV`; the Newt revision remains
independently pinned. The layer supports `wrynose` and depends on `onekvm`.

The pinned upstream runtime is 1.19.0. Its version is independent of the
extension package version.
After changing the upstream revision, regenerate the module and license
metadata with `bitbake -c update_modules pangolin-newt`.
