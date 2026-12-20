import SwiftUI
import WebKit

struct WebXbox: UIViewRepresentable {
 func makeUIView(context:Context)->WKWebView{
  let cfg=WKWebViewConfiguration()
  cfg.websiteDataStore = .default() // mantém login Microsoft salvo
  cfg.allowsInlineMediaPlayback = true
  cfg.mediaTypesRequiringUserActionForPlayback = []
  if let url=Bundle.main.url(forResource:"bettercloud",withExtension:"js"),
     let js=try? String(contentsOf:url,encoding:.utf8){
   let script=WKUserScript(source:js,injectionTime:.atDocumentStart,forMainFrameOnly:false)
   cfg.userContentController.addUserScript(script)
  }
  let web=WKWebView(frame:.zero,configuration:cfg)
  web.customUserAgent="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15"
  web.allowsBackForwardNavigationGestures=true
  web.load(URLRequest(url:URL(string:"https://play.xbox.com/")!))
  return web
 }
 func updateUIView(_ v:WKWebView,context:Context){}
}

struct Tela: View {
 var body:some View{
  ZStack(alignment:.topLeading){
   WebXbox().ignoresSafeArea()
   Text("H4YZ1N Better Cloud").font(.caption.bold())
    .padding(6).background(.black.opacity(0.55)).foregroundStyle(.green)
    .cornerRadius(8).padding(8)
  }
 }
}
@main struct AppBC: App { var body:some Scene{ WindowGroup{ Tela() } } }
