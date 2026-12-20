import SwiftUI
import WebKit

// Abre links target=_blank / window.open na mesma webview.
// Sem isso, botao de login que abre popup fica morto no WKWebView.
final class Coordinator: NSObject, WKUIDelegate {
 func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
              for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
  if navigationAction.targetFrame == nil, let url = navigationAction.request.url {
   webView.load(URLRequest(url: url))
  }
  return nil
 }
}

struct WebXbox: UIViewRepresentable {
 func makeCoordinator() -> Coordinator { Coordinator() }
 func makeUIView(context: Context) -> WKWebView {
  let cfg = WKWebViewConfiguration()
  cfg.websiteDataStore = .default() // mantém login Microsoft salvo
  cfg.allowsInlineMediaPlayback = true
  cfg.mediaTypesRequiringUserActionForPlayback = []
  if let url = Bundle.main.url(forResource: "bettercloud", withExtension: "js"),
     let js = try? String(contentsOf: url, encoding: .utf8) {
   // Só no frame principal: na v10 injetava em todo iframe (inclusive login).
   let script = WKUserScript(source: js, injectionTime: .atDocumentStart, forMainFrameOnly: true)
   cfg.userContentController.addUserScript(script)
  }
  let web = WKWebView(frame: .zero, configuration: cfg)
  web.uiDelegate = context.coordinator
  web.customUserAgent = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15"
  web.allowsBackForwardNavigationGestures = true
  web.load(URLRequest(url: URL(string: "https://play.xbox.com/")!))
  return web
 }
 func updateUIView(_ v: WKWebView, context: Context) {}
}

struct Tela: View {
 var body: some View {
  ZStack(alignment: .topLeading) {
   WebXbox().ignoresSafeArea()
   Text("H4YZ1N Better Cloud v10.1").font(.caption.bold())
    .padding(6).background(.black.opacity(0.55)).foregroundStyle(.green)
    .cornerRadius(8).padding(8)
  }
 }
}
@main struct AppBC: App { var body: some Scene { WindowGroup { Tela() } } }
