import SwiftUI
import WebKit
import GameController

// H4YZ1N Better Cloud v10.2.1
// Correcao sobre a v10.2: o ControladorWeb agora vive no Coordinator do
// UIViewRepresentable (retido pelo SwiftUI enquanto a tela existe).
// Na v10.2 ele era uma propriedade da struct da view e os delegates do
// WKWebView sao fracos (weak): nada garantia o controlador vivo, e se ele
// fosse liberado a ponte do controle e o popup de login morriam juntos.
// Tambem: evento gamepaddisconnected ao desconectar, null enviado uma vez
// so (sem evaluateJavaScript 60x/s a toa) e nome do controle via JSON.
let ponteJS = """
(function(){
  if (window.__h4PadInstalado) return; window.__h4PadInstalado = true;
  var estado = null;
  function botao(v){ return {pressed: v > 0.5, touched: v > 0.1, value: v}; }
  function montar(){
    if (!estado) return null;
    return {
      id: estado.id || 'H4YZ1N Controller (Bluetooth)',
      index: 0, connected: true, mapping: 'standard',
      timestamp: performance.now(),
      axes: estado.axes,
      buttons: estado.buttons.map(botao),
      hapticActuators: [], vibrationActuator: null
    };
  }
  window.__h4Pad = function(s){
    var novo = !estado && s;
    var saiu = estado && !s;
    var ultimo = saiu ? montar() : null;
    estado = s;
    if (novo) {
      var ev = new Event('gamepadconnected');
      ev.gamepad = montar();
      window.dispatchEvent(ev);
    } else if (saiu) {
      var ev2 = new Event('gamepaddisconnected');
      ev2.gamepad = ultimo;
      window.dispatchEvent(ev2);
    }
  };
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
 var tinhaControle = false
 func iniciarPonte(){
  timer?.invalidate()
  timer = Timer.scheduledTimer(withTimeInterval: 1.0/60.0, repeats: true) { [weak self] _ in
   guard let self, let web = self.web else { return }
   guard let controle = GCController.controllers().first,
         let pad = controle.extendedGamepad else {
    if self.tinhaControle {
     self.tinhaControle = false
     web.evaluateJavaScript("window.__h4Pad && window.__h4Pad(null)", completionHandler: nil)
    }
    return
   }
   self.tinhaControle = true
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
   let nome = controle.vendorName ?? "Controle Bluetooth"
   let nomeJSON = (try? JSONSerialization.data(withJSONObject: [nome]))
    .flatMap { String(data: $0, encoding: .utf8) } ?? "[\"Controle Bluetooth\"]"
   let js = "window.__h4Pad && window.__h4Pad({id:\(nomeJSON)[0],axes:\(eixos),buttons:\(b)})"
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
 // O Coordinator e retido pelo SwiftUI: e ele que mantem o controlador
 // (delegates fracos + timer da ponte) vivo enquanto a tela existe.
 func makeCoordinator() -> ControladorWeb { ControladorWeb() }
 func makeUIView(context: Context) -> WKWebView {
  let controlador = context.coordinator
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
 @Environment(\.scenePhase) var fase
 var body: some View { WebXbox().ignoresSafeArea().statusBar(hidden: true).persistentSystemOverlays(.hidden) }
}
@main struct AppBC: App { var body: some Scene { WindowGroup { Tela() } } }
