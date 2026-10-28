SUMMARY = "Pangolin Newt connector"
DESCRIPTION = "Newt opens an outbound tunnel to a Pangolin node."
HOMEPAGE = "https://github.com/fosrl/newt"
SECTION = "networking"
LICENSE = "AGPL-3.0-only"
LIC_FILES_CHKSUM = "file://src/${GO_IMPORT}/LICENSE;md5=4ae09d45eac4aa08d013b5f2e01c67f6"
PR = "r4"

GO_IMPORT = "github.com/fosrl/newt"
GO_INSTALL = "${GO_IMPORT}"
GO_LINKSHARED = ""
GO_EXTRA_LDFLAGS += "-X main.newtVersion=1.19.0"

# Separate from onekvm-extension-pangolin so a debug worktree does not delete
# this fetch. The package is not named newt: that name belongs to the OE
# whiptail library.
SRC_URI = "git://github.com/fosrl/newt.git;protocol=https;nobranch=1;destsuffix=${GO_SRCURI_DESTSUFFIX}"
SRCREV = "329d6a1c6509aa0769fa5bf3b8437518fc4e83df"

include pangolin-newt-go-mods.inc
include pangolin-newt-licenses.inc

inherit go-mod go-mod-update-modules onekvm-go-license-review

CGO_ENABLED = "0"
GOBUILDFLAGS:remove = "-buildmode=pie"
GOWORK = "off"
GOTOOLCHAIN = "local"
export GOWORK
export GOTOOLCHAIN

do_install() {
    install -d ${D}${bindir}
    install -m 0755 ${B}/${GO_BUILD_BINDIR}/newt ${D}${bindir}/newt
}

FILES:${PN} = "${bindir}/newt"
RREPLACES:${PN} += "onekvm-extension-pangolin-runtime (<= 1.0.0-r0)"
RCONFLICTS:${PN} += "onekvm-extension-pangolin-runtime (<= 1.0.0-r0)"
INSANE_SKIP:${PN} += "already-stripped"
