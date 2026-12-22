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
 case liquidGlass = "Liquid Glass", neon = "Neon H4YZ1N", escuro = "Escuro", porDoSol = "Pôr do Sol", vinil = "Vinil"
 var cores: [Color] {
  switch self {
  case .liquidGlass: return [Color(red:0.35,green:0.65,blue:1), Color(red:0.6,green:0.4,blue:1), Color(red:0.2,green:0.9,blue:0.75)]
  case .neon: return [Color.black, Color(red:0,green:0.22,blue:0.13), Color(red:0,green:0.08,blue:0.18)]
  case .escuro: return [Color.black, Color(white:0.13)]
  case .porDoSol: return [Color(red:0.9,green:0.35,blue:0.2), Color(red:0.4,green:0.12,blue:0.5)]
  case .vinil: return [Color(red:0.16,green:0.10,blue:0.06), Color(red:0.08,green:0.05,blue:0.04), Color.black]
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

final class Player: NSObject, ObservableObject {
 @Published var atual: Musica?
 @Published var tocando = false
 @Published var progresso: Double = 0
 @Published var erro = ""
 @Published var mostrarVideo = false
 let web: WKWebView
 private var timer: Timer?
 private var inicio: Date?
 private var acumulado: Double = 0
 override init() {
  let cfg = WKWebViewConfiguration()
  cfg.allowsInlineMediaPlayback = true
  cfg.allowsPictureInPictureMediaPlayback = true
  cfg.mediaTypesRequiringUserActionForPlayback = []
  let js = """
  (function(){
   var st=document.createElement('style');
   st.textContent='html,body{margin:0!important;padding:0!important;background:transparent!important;overflow:hidden!important}'
    +'body>*{display:none!important}'
    +'video,iframe{display:block!important;position:fixed!important;inset:0!important;width:100%!important;height:100%!important;z-index:99999!important}';
   document.documentElement.appendChild(st);
   function tocarTudo(){
    document.querySelectorAll('video,audio').forEach(function(v){
     v.style.display='block'; v.play().catch(function(){});
    });
    document.querySelectorAll('button').forEach(function(b){
     var t=(b.textContent||'').toLowerCase();
     if(t.indexOf('play')>=0||t.indexOf('tocar')>=0||t.indexOf('ouvir')>=0){b.click();}
    });
   }
   setTimeout(tocarTudo,800);
   setTimeout(tocarTudo,2000);
   setTimeout(tocarTudo,4000);
  })();
  """
  cfg.userContentController.addUserScript(
   WKUserScript(source: js, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
  web = WKWebView(frame: .zero, configuration: cfg)
  super.init()
  web.scrollView.isScrollEnabled = false
  web.isOpaque = false
  web.backgroundColor = .clear
  try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default)
  try? AVAudioSession.sharedInstance().setActive(true)
 }
 func tocar(_ m: Musica) {
  atual = m; erro = ""; progresso = 0; acumulado = 0
  inicio = Date(); tocando = true
  var info: [String: Any] = [
   MPMediaItemPropertyTitle: m.titulo,
   MPMediaItemPropertyArtist: m.artista,
   MPNowPlayingInfoPropertyPlaybackRate: 1.0
  ]
  if m.duracao > 0 { info[MPMediaItemPropertyPlaybackDuration] = Double(m.duracao) }
  MPNowPlayingInfoCenter.default().nowPlayingInfo = info
  let slug = m.titulo
   .folding(options: .diacriticInsensitive, locale: .current)
   .components(separatedBy: CharacterSet.alphanumerics.inverted)
   .filter { !$0.isEmpty }
   .joined(separator: "_")
  let url = "https://play.mtamusicas.com/\(slug)/\(m.id)"
  if let u = URL(string: url) {
   web.load(URLRequest(url: u))
  }
  timer?.invalidate()
  timer = Timer.scheduledTimer(withTimeInterval: 0.5, repeats: true) { [weak self] _ in
   guard let self, let m = self.atual, m.duracao > 0, self.tocando,
         let inicio = self.inicio else { return }
   let decorrido = self.acumulado + Date().timeIntervalSince(inicio)
   self.progresso = min(decorrido / Double(m.duracao), 1)
  }
 }
 func pausarRetomar() {
  if tocando {
   web.evaluateJavaScript(
    "document.querySelectorAll('video,audio').forEach(function(v){v.pause();});"
    + "document.querySelectorAll('iframe').forEach(function(f){"
    + "f.contentWindow.postMessage(JSON.stringify({event:'command',func:'pauseVideo',args:[]}),'*');});")
   if let inicio { acumulado += Date().timeIntervalSince(inicio) }
   tocando = false
  } else {
   web.evaluateJavaScript(
    "document.querySelectorAll('video,audio').forEach(function(v){v.play().catch(function(){});});"
    + "document.querySelectorAll('iframe').forEach(function(f){"
    + "f.contentWindow.postMessage(JSON.stringify({event:'command',func:'playVideo',args:[]}),'*');});")
   inicio = Date()
   tocando = true
  }
 }
 func buscar(_ f: Double) {
  guard let m = atual, m.duracao > 0 else { return }
  let alvo = Double(m.duracao) * f
  acumulado = alvo; inicio = Date(); progresso = f
  web.evaluateJavaScript(
   "document.querySelectorAll('video,audio').forEach(function(v){v.currentTime=\(alvo);});"
   + "document.querySelectorAll('iframe').forEach(function(fr){"
   + "fr.contentWindow.postMessage(JSON.stringify({event:'command',func:'seekTo',args:[\(alvo),true]}),'*');});")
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
    if tema == .vinil, let m = player.atual {
     DiscoVinil(capa: m.capa, girando: player.tocando)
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

struct DiscoVinil: View {
 let capa: String
 let girando: Bool
 @State private var angulo: Double = 0
 var body: some View {
  ZStack {
   ZStack {
   Circle().fill(Color.black)
    .frame(width: 230, height: 230)
    .overlay(Circle().stroke(Color.white.opacity(0.14), lineWidth: 1).padding(14))
    .overlay(Circle().stroke(Color.white.opacity(0.10), lineWidth: 1).padding(34))
    .overlay(Circle().stroke(Color.white.opacity(0.08), lineWidth: 1).padding(54))
    .shadow(color: .black.opacity(0.6), radius: 14, y: 8)
   AsyncImage(url: URL(string: capa)) { img in img.resizable().scaledToFill() }
    placeholder: { Color(red:0.75,green:0.15,blue:0.12) }
    .frame(width: 92, height: 92).clipShape(Circle())
   Circle().fill(Color.white).frame(width: 12, height: 12)
   }
   .rotationEffect(.degrees(angulo))
   Capsule().fill(Color(white:0.82))
    .frame(width: 8, height: 118)
    .rotationEffect(.degrees(girando ? 24 : 6), anchor: .top)
    .offset(x: 104, y: -62)
   Circle().fill(Color(white:0.65)).frame(width: 30, height: 30)
    .offset(x: 104, y: -118)
  }
  .onAppear { girar() }
  .onChange(of: girando) { _ in girar() }
 }
 func girar() {
  if girando {
   withAnimation(.linear(duration: 3.2).repeatForever(autoreverses: false)) {
    angulo += 360
   }
  } else {
   withAnimation(.easeOut(duration: 0.6)) { }
  }
 }
}
