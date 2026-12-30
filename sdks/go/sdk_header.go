package flagship

import (
	"net/http"
	"runtime/debug"
	"strings"
)

const modulePath = "github.com/cloudflare/flagship/sdks/go"

var sdkHeader = "go/" + sdkVersion(debug.ReadBuildInfo())

// sdkVersion returns the version of this module in the running binary, or
// "unknown" when it was not built from a released version.
func sdkVersion(info *debug.BuildInfo, ok bool) string {
	if !ok {
		return "unknown"
	}
	for _, dep := range info.Deps {
		if dep.Path != modulePath {
			continue
		}
		if dep.Replace != nil {
			dep = dep.Replace
		}
		if version := strings.TrimPrefix(dep.Version, "v"); version != "" && version != "(devel)" {
			return version
		}
	}
	return "unknown"
}

// setSDKHeader identifies the SDK unless the caller already set the header
// under any casing.
func setSDKHeader(headers http.Header) {
	for key := range headers {
		if strings.EqualFold(key, "Flagship-SDK") {
			return
		}
	}
	headers.Set("Flagship-SDK", sdkHeader)
}
