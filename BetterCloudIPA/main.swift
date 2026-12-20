import SwiftUI
import WebKit
import GameController

// Ponte de controle: WKWebView nao expoe o controle Bluetooth pra pagina.
// Le o GCController nativo e injeta um gamepad virtual via navigator.getGamepads.
let ponteJS = """
(function(){
  if (window.__h4PadInstalado) return; window.__h4PadInstalado = true;
  var estado = null;
  function botao(v){ return {pressed: v > 0.5, touched: v > 0.1, value: v}; }
  window.__h4Pad = function(s){
    var novo = !estado && s;
    estado = s;
    if (novo) {
      var ev = new Event('gamepadconnected');
      ev.gamepad = montar();
      window.dispatchEvent(ev);
    }
  };
  function montar(){
    if (!estado) return null;
    return {
      id: estado.id || 'H4YZ1N Controller (Bluetooth)',
      index: 0, connected: true, mapping: 'standard',
      timestamp: performance.now(),
      axes: estado.axes,
      buttons: estado.buttons.map(botao)
    };
  }
  var original = navigator.getGamepads ? navigator.getGamepads.bind(navigator) : null;
  navigator.getGamepads = function(){
    var pad = montar();
    if (pad) return [pad, null, null, null];
    return original ? original() : [null, null, null, null];
  };
})();
"""

final class ControladorWeb: NSObject, WKNavigationDelegate, WKUIDelegate {
 var web: WKWebView?
 var timer: Timer?
 func iniciarPonte(){
  timer?.invalidate()
  timer = Timer.scheduledTimer(withTimeInterval: 1.0/60.0, repeats: true) { [weak self] _ in
   guard let self, let web = self.web else { return }
   guard let pad = GCController.controllers().first?.extendedGamepad else {
    web.evaluateJavaScript("window.__h4Pad && window.__h4Pad(null)", completionHandler: nil)
    return
   }
   let b: [Float] = [
    pad.buttonA.isPressed ? 1 : 0, pad.buttonB.isPressed ? 1 : 0,
    pad.buttonX.isPressed ? 1 : 0, pad.buttonY.isPressed ? 1 : 0,
    pad.leftShoulder.isPressed ? 1 : 0, pad.rightShoulder.isPressed ? 1 : 0,
    pad.leftTrigger.value, pad.rightTrigger.value,
    pad.buttonOptions?.isPressed == true ? 1 : 0,
    pad.buttonMenu.isPressed ? 1 : 0,
    pad.leftThumbstickButton?.isPressed == true ? 1 : 0,
    pad.rightThumbstickButton?.isPressed == true ? 1 : 0,
    pad.dpad.up.isPressed ? 1 : 0, pad.dpad.down.isPressed ? 1 : 0,
    pad.dpad.left.isPressed ? 1 : 0, pad.dpad.right.isPressed ? 1 : 0,
    pad.buttonHome?.isPressed == true ? 1 : 0
   ]
   let eixos: [Float] = [
    pad.leftThumbstick.xAxis.value, -pad.leftThumbstick.yAxis.value,
    pad.rightThumbstick.xAxis.value, -pad.rightThumbstick.yAxis.value
   ]
   let nome = (GCController.controllers().first?.vendorName ?? "Controle Bluetooth")
    .replacingOccurrences(of: "'", with: "")
   let js = "window.__h4Pad && window.__h4Pad({id:'\(nome)',axes:\(eixos),buttons:\(b)})"
   web.evaluateJavaScript(js, completionHandler: nil)
  }
 }
 func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
              for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
  if navigationAction.targetFrame == nil { webView.load(navigationAction.request) }
  return nil
 }
}

struct WebXbox: UIViewRepresentable {
 let controlador = ControladorWeb()
 func makeUIView(context: Context) -> WKWebView {
  let cfg = WKWebViewConfiguration()
  cfg.websiteDataStore = .default()
  cfg.allowsInlineMediaPlayback = true
  cfg.mediaTypesRequiringUserActionForPlayback = []
  cfg.userContentController.addUserScript(
   WKUserScript(source: ponteJS, injectionTime: .atDocumentStart, forMainFrameOnly: true))
  if let url = Bundle.main.url(forResource: "bettercloud", withExtension: "js"),
     let js = try? String(contentsOf: url, encoding: .utf8) {
   cfg.userContentController.addUserScript(
    WKUserScript(source: js, injectionTime: .atDocumentStart, forMainFrameOnly: true))
  }
  let web = WKWebView(frame: .zero, configuration: cfg)
  web.customUserAgent = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15"
  web.allowsBackForwardNavigationGestures = true
  web.navigationDelegate = controlador
  web.uiDelegate = controlador
  controlador.web = web
  controlador.iniciarPonte()
  web.load(URLRequest(url: URL(string: "https://www.xbox.com/pt-BR/play/consoles")!))
  return web
 }
 func updateUIView(_ v: WKWebView, context: Context) {}
}

struct Tela: View {
 var body: some View { WebXbox().ignoresSafeArea() }
}
@main struct AppBC: App { var body: some Scene { WindowGroup { Tela() } } }
