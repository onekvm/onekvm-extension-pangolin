# OpenEmbedded layer

This layer packages the Pangolin Newt extension for OneKVM. The integrating
distro must set `ONEKVM_COMPONENT_SRCREV`; the Newt revision remains
independently pinned. The layer supports `wrynose` and depends on `onekvm`.
