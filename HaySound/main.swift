import SwiftUI
import AVFoundation
import MediaPlayer
import WebKit

struct Musica: Identifiable {
 let id: String
 let titulo: String
 let artista: String
 let capa: String
 let duracao: Int
}
enum Tema: String, CaseIterable {
 case liquidGlass = "Liquid Glass", neon = "Neon H4YZ1N", escuro = "Escuro", porDoSol = "Pôr do Sol"
 var cores: [Color] {
  switch self {
  case .liquidGlass: return [Color(red:0.35,green:0.65,blue:1), Color(red:0.6,green:0.4,blue:1), Color(red:0.2,green:0.9,blue:0.75)]
  case .neon: return [Color.black, Color(red:0,green:0.22,blue:0.13), Color(red:0,green:0.08,blue:0.18)]
  case .escuro: return [Color.black, Color(white:0.13)]
  case .porDoSol: return [Color(red:0.9,green:0.35,blue:0.2), Color(red:0.4,green:0.12,blue:0.5)]
  }
 }
 var vidro: Double { self == .liquidGlass ? 0.32 : 0.5 }
}

let instancias = [
 "https://api.piped.private.coffee",
 "https://pipedapi.leptons.xyz",
 "https://pipedapi.adminforge.de",
 "https://api.piped.yt",
 "https://pipedapi.drgns.space",
 "https://pipedapi.owo.si",
 "https://piped-api.privacy.com.de",
 "https://pipedapi.kavin.rocks"
]

final class Player: NSObject, ObservableObject, WKScriptMessageHandler {
 @Published var atual: Musica?
 @Published var tocando = false
 @Published var progresso: Double = 0
 @Published var erro = ""
 @Published var mostrarVideo = false
 let web: WKWebView
 override init() {
  let cfg = WKWebViewConfiguration()
  cfg.allowsInlineMediaPlayback = true
  cfg.allowsPictureInPictureMediaPlayback = true
  cfg.mediaTypesRequiringUserActionForPlayback = []
  web = WKWebView(frame: .zero, configuration: cfg)
  super.init()
  cfg.userContentController.add(self, name: "haysound")
  web.scrollView.isScrollEnabled = false
  web.isOpaque = false
  web.backgroundColor = .clear
  try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default)
  try? AVAudioSession.sharedInstance().setActive(true)
 }
 func userContentController(_ c: WKUserContentController, didReceive msg: WKScriptMessage) {
  guard let d = msg.body as? [String: Any] else { return }
  if let estado = d["estado"] as? Int { tocando = (estado == 1) }
  if let atualT = d["tempo"] as? Double, let dur = d["duracao"] as? Double, dur > 0 {
   progresso = atualT / dur
  }
  if let erroCod = d["erro"] as? Int, erroCod != 0 {
   erro = "Essa música não deixou tocar. Tenta outra."
   tocando = false
  }
 }
 func tocar(_ m: Musica) {
  atual = m; erro = ""; progresso = 0; tocando = true
  var info: [String: Any] = [
   MPMediaItemPropertyTitle: m.titulo,
   MPMediaItemPropertyArtist: m.artista,
   MPNowPlayingInfoPropertyPlaybackRate: 1.0
  ]
  if m.duracao > 0 { info[MPMediaItemPropertyPlaybackDuration] = Double(m.duracao) }
  MPNowPlayingInfoCenter.default().nowPlayingInfo = info
  let html = """
  <!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
  <style>html,body{margin:0;padding:0;background:transparent;overflow:hidden}
  iframe{width:100vw;height:100vh;border:0}</style></head><body>
  <div id="p"></div>
  <script src="https://www.youtube.com/iframe_api"></script>
  <script>
  var player;
  function onYouTubeIframeAPIReady(){
   player=new YT.Player('p',{videoId:'\(m.id)',
    playerVars:{autoplay:1,playsinline:1,controls:0,rel:0,modestbranding:1},
    events:{
     onReady:function(e){e.target.playVideo();},
     onStateChange:function(e){
      window.webkit.messageHandlers.haysound.postMessage({estado:e.data});
     },
     onError:function(e){
      window.webkit.messageHandlers.haysound.postMessage({erro:e.data});
     }
    }});
   setInterval(function(){
    if(player && player.getDuration){
     window.webkit.messageHandlers.haysound.postMessage(
      {tempo:player.getCurrentTime(),duracao:player.getDuration()});
    }
   },500);
  }
  function hsPlay(){if(player)player.playVideo();}
  function hsPause(){if(player)player.pauseVideo();}
  function hsSeek(f){if(player)player.seekTo(player.getDuration()*f,true);}
  </script></body></html>
  """
  web.loadHTMLString(html, baseURL: URL(string: "https://www.youtube.com"))
 }
 func pausarRetomar() {
  web.evaluateJavaScript(tocando ? "hsPause()" : "hsPlay()")
  tocando.toggle()
 }
 func buscar(_ f: Double) {
  web.evaluateJavaScript("hsSeek(\(f))")
 }
}
struct VideoView: UIViewRepresentable {
 let player: Player
 func makeUIView(context: Context) -> WKWebView { player.web }
 func updateUIView(_ v: WKWebView, context: Context) {}
}
struct Tela: View {
 @StateObject var player = Player()
 @State var busca = "phonk"
 @State var musicas: [Musica] = []
 @State var favoritos: Set<String> = Set(UserDefaults.standard.stringArray(forKey: "haysound_fav3") ?? [])
 @State var tema: Tema = Tema(rawValue: UserDefaults.standard.string(forKey: "haysound_tema") ?? "") ?? .liquidGlass
 @State var carregando = false
 @State var soFavoritos = false
 var lista: [Musica] { soFavoritos ? musicas.filter { favoritos.contains($0.id) } : musicas }
 var body: some View {
  ZStack {
   LinearGradient(colors: tema.cores, startPoint: .topLeading, endPoint: .bottomTrailing)
    .ignoresSafeArea()
   VStack(spacing: 10) {
    HStack {
     VStack(alignment: .leading, spacing: 2) {
      Text("HaySound").font(.largeTitle.bold()).foregroundStyle(.white)
      Text("© H4YZ1N · @XzFelipeZs").font(.caption).foregroundStyle(.white.opacity(0.85))
     }
     Spacer()
     Menu {
      ForEach(Tema.allCases, id: \.self) { t in
       Button(t.rawValue) { tema = t; UserDefaults.standard.set(t.rawValue, forKey: "haysound_tema") }
      }
     } label: {
      Label(tema.rawValue, systemImage: "paintpalette.fill")
       .font(.caption.bold()).padding(9)
       .background(.white.opacity(tema.vidro)).foregroundStyle(.white).cornerRadius(14)
     }
    }
    HStack {
     Image(systemName: "magnifyingglass").foregroundStyle(.white.opacity(0.8))
     TextField("Buscar música ou artista", text: $busca)
      .foregroundStyle(.white).autocorrectionDisabled()
      .onSubmit { Task { await pesquisar() } }
     Button("Buscar") { Task { await pesquisar() } }.bold().foregroundStyle(.white)
    }
    .padding(12).background(.white.opacity(tema.vidro)).cornerRadius(16)
    HStack {
     Toggle("Só favoritos", isOn: $soFavoritos).foregroundStyle(.white).font(.subheadline.bold())
     Spacer()
     if carregando { ProgressView().tint(.white) }
    }
    if !player.erro.isEmpty {
     Text(player.erro).font(.caption).foregroundStyle(.white)
      .padding(8).background(.red.opacity(0.55)).cornerRadius(10)
    }
    List(lista) { m in
     HStack(spacing: 12) {
      AsyncImage(url: URL(string: m.capa)) { img in img.resizable().scaledToFill() }
       placeholder: { Color.white.opacity(0.25) }
       .frame(width: 56, height: 56).cornerRadius(12).clipped()
      VStack(alignment: .leading, spacing: 2) {
       Text(m.titulo).bold().foregroundStyle(.white).lineLimit(2)
       Text(m.artista).font(.caption).foregroundStyle(.white.opacity(0.85)).lineLimit(1)
       if m.duracao > 0 {
        Text("\(m.duracao / 60):\(String(format: "%02d", m.duracao % 60))")
         .font(.caption2).foregroundStyle(.white.opacity(0.7))
       }
      }
      Spacer()
      Button {
       if favoritos.contains(m.id) { favoritos.remove(m.id) } else { favoritos.insert(m.id) }
       UserDefaults.standard.set(Array(favoritos), forKey: "haysound_fav3")
      } label: {
       Image(systemName: favoritos.contains(m.id) ? "heart.fill" : "heart")
        .foregroundStyle(favoritos.contains(m.id) ? .pink : .white)
      }.buttonStyle(.plain)
      Button { player.tocar(m) } label: {
       Image(systemName: "play.circle.fill").font(.title).foregroundStyle(.white)
      }.buttonStyle(.plain)
     }
     .listRowBackground(Color.white.opacity(tema.vidro * 0.65))
    }
    .listStyle(.plain).scrollContentBackground(.hidden)
    if player.atual != nil && player.mostrarVideo {
     VideoView(player: player)
      .frame(height: 200).cornerRadius(18).clipped()
    } else if player.atual != nil {
     VideoView(player: player).frame(width: 1, height: 1).opacity(0.01)
    }
    if let m = player.atual {
     VStack(spacing: 6) {
      HStack(spacing: 10) {
       AsyncImage(url: URL(string: m.capa)) { img in img.resizable().scaledToFill() }
        placeholder: { Color.white.opacity(0.25) }
        .frame(width: 46, height: 46).cornerRadius(10).clipped()
       VStack(alignment: .leading, spacing: 1) {
        Text(m.titulo).bold().foregroundStyle(.white).lineLimit(1)
        Text(m.artista).font(.caption).foregroundStyle(.white.opacity(0.85)).lineLimit(1)
       }
       Spacer()
       Button { player.mostrarVideo.toggle() } label: {
        Image(systemName: player.mostrarVideo ? "pip.exit" : "pip.enter")
         .font(.title3).foregroundStyle(.white)
       }
       Button { player.pausarRetomar() } label: {
        Image(systemName: player.tocando ? "pause.circle.fill" : "play.circle.fill")
         .font(.largeTitle).foregroundStyle(.white)
       }
      }
      Slider(value: Binding(get: { player.progresso }, set: { player.buscar($0) }), in: 0...1)
       .tint(.white)
      Text("Música inteira · popup no botão PiP · tema \(tema.rawValue)")
       .font(.caption2).foregroundStyle(.white.opacity(0.8))
     }
     .padding(12).background(.white.opacity(tema.vidro)).cornerRadius(18)
    }
   }
   .padding(.horizontal).padding(.top, 54).padding(.bottom, 30)
  }
  .ignoresSafeArea()
  .statusBarHidden(true)
  .task { await pesquisar() }
 }
 func pesquisar() async {
  let termo = busca.trimmingCharacters(in: .whitespaces)
  guard !termo.isEmpty,
        let q = termo.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed)
  else { return }
  carregando = true; defer { carregando = false }
  for base in instancias {
   guard let url = URL(string: "\(base)/search?q=\(q)&filter=music_songs"),
         let (dados, _) = try? await URLSession.shared.data(from: url),
         let obj = try? JSONSerialization.jsonObject(with: dados) as? [String: Any],
         let itens = obj["items"] as? [[String: Any]], !itens.isEmpty
   else { continue }
   musicas = itens.compactMap { item in
    guard let caminho = item["url"] as? String,
          let id = caminho.split(separator: "=").last.map(String.init),
          let titulo = item["title"] as? String
    else { return nil }
    return Musica(
     id: id, titulo: titulo,
     artista: (item["uploaderName"] as? String) ?? "",
     capa: (item["thumbnail"] as? String) ?? "",
     duracao: (item["duration"] as? Int) ?? 0)
   }
   if !musicas.isEmpty { return }
  }
 }
}
@main struct AppHaySound: App { var body: some Scene { WindowGroup { Tela() } } }
