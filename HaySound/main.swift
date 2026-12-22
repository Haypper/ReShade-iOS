import SwiftUI
import WebKit
import AVFoundation

final class Navegador: NSObject, ObservableObject, WKNavigationDelegate {
 let web: WKWebView
 @Published var carregando = true
 override init() {
  let cfg = WKWebViewConfiguration()
  cfg.allowsInlineMediaPlayback = true
  cfg.allowsPictureInPictureMediaPlayback = true
  cfg.mediaTypesRequiringUserActionForPlayback = []
  let js = """
  (function(){
   var meta=document.createElement('meta');
   meta.name='viewport';
   meta.content='width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover';
   document.head.appendChild(meta);
   var st=document.createElement('style');
   st.textContent='html,body{margin:0!important;padding:0!important;width:100%!important;min-height:100%!important}';
   document.head.appendChild(st);
   window.haysoundPip=function(){
     var v=document.querySelector('video');
     if(v && document.pictureInPictureEnabled && !document.pictureInPictureElement){
       v.requestPictureInPicture().catch(function(){});
       return 'pip';
     }
     return 'sem-video';
   };
  })();
  """
  cfg.userContentController.addUserScript(
   WKUserScript(source: js, injectionTime: .atDocumentEnd, forMainFrameOnly: false))
  web = WKWebView(frame: .zero, configuration: cfg)
  super.init()
  web.navigationDelegate = self
  web.scrollView.contentInsetAdjustmentBehavior = .never
  web.scrollView.bounces = false
  web.isOpaque = false
  web.backgroundColor = .black
  web.scrollView.backgroundColor = .black
  try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default)
  try? AVAudioSession.sharedInstance().setActive(true)
  web.load(URLRequest(url: URL(string: "https://mtamusicas.com.br")!))
 }
 func webView(_ w: WKWebView, didFinish n: WKNavigation!) { carregando = false }
 func pip() { web.evaluateJavaScript("window.haysoundPip && window.haysoundPip()") }
 func recarregar() { web.reload() }
 func voltar() { if web.canGoBack { web.goBack() } }
}
struct WebView: UIViewRepresentable {
 let nav: Navegador
 func makeUIView(context: Context) -> WKWebView { nav.web }
 func updateUIView(_ v: WKWebView, context: Context) {}
}
struct Tela: View {
 @StateObject var nav = Navegador()
 @State var mostrarBarra = true
 var body: some View {
  ZStack(alignment: .bottomTrailing) {
   Color.black.ignoresSafeArea()
   WebView(nav: nav).ignoresSafeArea(.all)
   if nav.carregando {
    VStack(spacing: 10) {
     ProgressView().tint(.green).scaleEffect(1.4)
     Text("HaySound").font(.title.bold()).foregroundStyle(.white)
     Text("© H4YZ1N · @XzFelipeZs").font(.caption).foregroundStyle(.white.opacity(0.8))
    }
   }
   if mostrarBarra {
    HStack(spacing: 14) {
     Button { nav.voltar() } label: { Image(systemName: "chevron.left") }
     Button { nav.recarregar() } label: { Image(systemName: "arrow.clockwise") }
     Button { nav.pip() } label: { Image(systemName: "pip.enter") }
     Button { mostrarBarra = false } label: { Image(systemName: "eye.slash") }
    }
    .font(.headline).foregroundStyle(.white)
    .padding(.horizontal, 16).padding(.vertical, 11)
    .background(.ultraThinMaterial).cornerRadius(22)
    .padding(.trailing, 14).padding(.bottom, 26)
   } else {
    Button { mostrarBarra = true } label: {
     Image(systemName: "music.note").font(.headline).foregroundStyle(.white)
      .padding(12).background(.ultraThinMaterial).clipShape(Circle())
    }
    .padding(.trailing, 14).padding(.bottom, 26)
   }
  }
  .statusBarHidden(true)
  .persistentSystemOverlays(.hidden)
 }
}
@main struct AppHaySound: App { var body: some Scene { WindowGroup { Tela() } } }
