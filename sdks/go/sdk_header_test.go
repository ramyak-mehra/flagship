package flagship

import (
	"context"
	"net/http"
	"reflect"
	"runtime/debug"
	"testing"
)

func TestSDKVersion(t *testing.T) {
	dep := func(module debug.Module) *debug.BuildInfo {
		return &debug.BuildInfo{Deps: []*debug.Module{{Path: "example.com/other", Version: "v9.9.9"}, &module}}
	}
	tests := map[string]struct {
		info *debug.BuildInfo
		ok   bool
		want string
	}{
		"released":         {dep(debug.Module{Path: modulePath, Version: "v0.8.0"}), true, "0.8.0"},
		"replaced":         {dep(debug.Module{Path: modulePath, Version: "v0.8.0", Replace: &debug.Module{Path: "example.com/fork", Version: "v0.8.1"}}), true, "0.8.1"},
		"local replace":    {dep(debug.Module{Path: modulePath, Version: "v0.8.0", Replace: &debug.Module{Path: "../flagship"}}), true, "unknown"},
		"devel":            {dep(debug.Module{Path: modulePath, Version: "(devel)"}), true, "unknown"},
		"not a dependency": {&debug.BuildInfo{}, true, "unknown"},
		"no build info":    {nil, false, "unknown"},
	}
	for name, test := range tests {
		t.Run(name, func(t *testing.T) {
			if got := sdkVersion(test.info, test.ok); got != test.want {
				t.Fatalf("sdkVersion() = %q, want %q", got, test.want)
			}
		})
	}
}

func TestRequestHeadersIdentifySDK(t *testing.T) {
	tests := map[string]struct{ headers, want http.Header }{
		"default": {
			http.Header{"User-Agent": []string{"my-app/1.0"}},
			http.Header{"User-Agent": []string{"my-app/1.0"}, "Flagship-Sdk": []string{sdkHeader}},
		},
		"caller override": {
			http.Header{"flagship-sdk": []string{"wrapper/1.0.0"}},
			http.Header{"flagship-sdk": []string{"wrapper/1.0.0"}},
		},
	}
	for name, test := range tests {
		t.Run(name, func(t *testing.T) {
			client, err := NewClient(Options{Endpoint: "https://api.example.com/evaluate", Headers: test.headers})
			if err != nil {
				t.Fatal(err)
			}
			got, err := client.requestHeaders(context.Background())
			if err != nil {
				t.Fatal(err)
			}
			if !reflect.DeepEqual(got, test.want) {
				t.Fatalf("headers = %#v, want %#v", got, test.want)
			}
		})
	}
}
