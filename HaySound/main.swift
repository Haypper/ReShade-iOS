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
 private var avLocal: AVPlayer?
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
  let local = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
   .appendingPathComponent("\(m.id).m4a")
  if FileManager.default.fileExists(atPath: local.path) {
   avLocal = AVPlayer(url: local); avLocal?.play()
   timer?.invalidate()
   timer = Timer.scheduledTimer(withTimeInterval: 0.5, repeats: true) { [weak self] _ in
    guard let self, let av = self.avLocal, let item = av.currentItem else { return }
    let dur = item.duration.seconds
    if dur.isFinite && dur > 0 { self.progresso = av.currentTime().seconds / dur }
   }
   return
  }
  avLocal = nil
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
  if let avLocal {
   if tocando { avLocal.pause() } else { avLocal.play() }
   tocando.toggle(); return
  }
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
  if let avLocal {
   avLocal.seek(to: CMTime(seconds: alvo, preferredTimescale: 600))
   progresso = f; return
  }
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
 @State var perfis: [Perfil] = carregarPerfis()
 @State var perfilAtual: Perfil? = nil
 @State var playlists: [Playlist] = carregarPlaylists()
 @State var playlistSelecionada: String? = nil
 @State var novaPlaylist = ""
 @State var criandoPlaylist = false
 @State var timerMinutos = 0
 @State var timerTask: Task<Void, Never>? = nil
 @State var baixadas: Set<String> = Set(UserDefaults.standard.stringArray(forKey: "haysound_offline") ?? [])
 @State var baixando: Set<String> = []
 var lista: [Musica] {
  var base = musicas
  if let pid = playlistSelecionada,
     let pl = playlists.first(where: { $0.id == pid }) {
   base = base.filter { pl.musicas.contains($0.id) }
  }
  return soFavoritos ? base.filter { favoritos.contains($0.id) } : base
 }
 var body: some View {
  if perfilAtual == nil {
   TelaPerfis(perfis: $perfis) { perfil in perfilAtual = perfil }
  } else {
  ZStack {
   LinearGradient(colors: tema.cores, startPoint: .topLeading, endPoint: .bottomTrailing)
    .ignoresSafeArea()
   VStack(spacing: 10) {
    HStack {
     VStack(alignment: .leading, spacing: 2) {
      Text("HaySound").font(.largeTitle.bold()).foregroundStyle(.white)
      Text(perfilAtual.map { "Olá, \($0.nome) · © H4YZ1N" } ?? "© H4YZ1N · @XzFelipeZs")
       .font(.caption).foregroundStyle(.white.opacity(0.85))
     }
     Spacer()
     if let perfil = perfilAtual {
      Button { perfilAtual = nil } label: { BolhaPerfil(perfil: perfil, tamanho: 44) }
     }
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
    ScrollView(.horizontal, showsIndicators: false) {
     HStack(spacing: 8) {
      Button { playlistSelecionada = nil } label: {
       Text("Tudo").font(.caption.bold()).padding(.horizontal, 12).padding(.vertical, 7)
        .background(playlistSelecionada == nil ? Color.white.opacity(0.85) : Color.white.opacity(tema.vidro))
        .foregroundStyle(playlistSelecionada == nil ? .black : .white).cornerRadius(14)
      }
      ForEach(playlists) { pl in
       Button { playlistSelecionada = pl.id } label: {
        Text(pl.nome).font(.caption.bold()).padding(.horizontal, 12).padding(.vertical, 7)
         .background(playlistSelecionada == pl.id ? Color.white.opacity(0.85) : Color.white.opacity(tema.vidro))
         .foregroundStyle(playlistSelecionada == pl.id ? .black : .white).cornerRadius(14)
       }
      }
      Button { criandoPlaylist = true } label: {
       Label("Playlist", systemImage: "plus").font(.caption.bold())
        .padding(.horizontal, 12).padding(.vertical, 7)
        .background(Color.white.opacity(tema.vidro)).foregroundStyle(.white).cornerRadius(14)
      }
      Menu {
       Button("Desligado") { definirTimer(0) }
       Button("5 minutos") { definirTimer(5) }
       Button("15 minutos") { definirTimer(15) }
       Button("30 minutos") { definirTimer(30) }
       Button("1 hora") { definirTimer(60) }
      } label: {
       Label(timerMinutos == 0 ? "Timer" : "\(timerMinutos) min",
             systemImage: "moon.zzz.fill")
        .font(.caption.bold()).padding(.horizontal, 12).padding(.vertical, 7)
        .background(Color.white.opacity(tema.vidro)).foregroundStyle(.white).cornerRadius(14)
      }
     }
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
      Menu {
       ForEach(playlists) { pl in
        Button("Adicionar em \(pl.nome)") {
         if let i = playlists.firstIndex(where: { $0.id == pl.id }),
            !playlists[i].musicas.contains(m.id) {
          playlists[i].musicas.append(m.id); salvarPlaylists(playlists)
         }
        }
       }
       Button("Nova playlist") { criandoPlaylist = true }
      } label: {
       Image(systemName: "text.badge.plus").foregroundStyle(.white)
      }
      Button { Task { await baixar(m) } } label: {
       Image(systemName: baixadas.contains(m.id) ? "arrow.down.circle.fill"
             : (baixando.contains(m.id) ? "hourglass" : "arrow.down.circle"))
        .foregroundStyle(baixadas.contains(m.id) ? .green : .white)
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
  .alert("Nova playlist", isPresented: $criandoPlaylist) {
   TextField("Nome da playlist", text: $novaPlaylist)
   Button("Criar") {
    let nome = novaPlaylist.trimmingCharacters(in: .whitespaces)
    if !nome.isEmpty {
     playlists.append(Playlist(nome: nome)); salvarPlaylists(playlists)
    }
    novaPlaylist = ""
   }
   Button("Cancelar", role: .cancel) { novaPlaylist = "" }
  }
  }
 }
 }
 func definirTimer(_ minutos: Int) {
  timerMinutos = minutos
  timerTask?.cancel()
  guard minutos > 0 else { return }
  timerTask = Task {
   try? await Task.sleep(nanoseconds: UInt64(minutos) * 60 * 1_000_000_000)
   if !Task.isCancelled && player.tocando { player.pausarRetomar() }
   timerMinutos = 0
  }
 }
 func baixar(_ m: Musica) async {
  guard !baixadas.contains(m.id), !baixando.contains(m.id) else { return }
  baixando.insert(m.id); defer { baixando.remove(m.id) }
  for base in instancias {
   guard let url = URL(string: "\(base)/streams/\(m.id)"),
         let (dados, _) = try? await URLSession.shared.data(from: url),
         let obj = try? JSONSerialization.jsonObject(with: dados) as? [String: Any],
         let audios = obj["audioStreams"] as? [[String: Any]],
         let melhor = audios.sorted(by: {
          (($0["bitrate"] as? Int) ?? 0) > (($1["bitrate"] as? Int) ?? 0)
         }).first,
         let s = melhor["url"] as? String, let u = URL(string: s),
         let (arquivo, _) = try? await URLSession.shared.download(from: u)
   else { continue }
   let destino = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
    .appendingPathComponent("\(m.id).m4a")
   try? FileManager.default.removeItem(at: destino)
   if (try? FileManager.default.moveItem(at: arquivo, to: destino)) != nil {
    baixadas.insert(m.id)
    UserDefaults.standard.set(Array(baixadas), forKey: "haysound_offline")
    return
   }
  }
  player.erro = "Download bloqueado pela fonte agora. Tenta depois."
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
  if perfilAtual == nil {
   TelaPerfis(perfis: $perfis) { perfil in perfilAtual = perfil }
  } else {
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

// MARK: - Perfis estilo bolha, playlists, timer e offline
struct Perfil: Identifiable, Codable {
 var id: String = UUID().uuidString
 var nome: String
 var cor: Int
 var cores: [Color] {
  let paletas: [[Color]] = [
   [.orange, .pink], [.blue, .purple], [.green, .teal],
   [.red, .orange], [.purple, .pink], [.cyan, .blue]
  ]
  return paletas[abs(cor) % paletas.count]
 }
}
struct Playlist: Identifiable, Codable {
 var id: String = UUID().uuidString
 var nome: String
 var musicas: [String] = []
}
func carregarPerfis() -> [Perfil] {
 if let d = UserDefaults.standard.data(forKey: "haysound_perfis"),
    let p = try? JSONDecoder().decode([Perfil].self, from: d), !p.isEmpty { return p }
 return [Perfil(nome: "Hayzin", cor: 0)]
}
func salvarPerfis(_ p: [Perfil]) {
 if let d = try? JSONEncoder().encode(p) {
  UserDefaults.standard.set(d, forKey: "haysound_perfis")
 }
}
func carregarPlaylists() -> [Playlist] {
 if let d = UserDefaults.standard.data(forKey: "haysound_playlists"),
    let p = try? JSONDecoder().decode([Playlist].self, from: d) { return p }
 return []
}
func salvarPlaylists(_ p: [Playlist]) {
 if let d = try? JSONEncoder().encode(p) {
  UserDefaults.standard.set(d, forKey: "haysound_playlists")
 }
}
struct BolhaPerfil: View {
 let perfil: Perfil
 var tamanho: CGFloat = 92
 var body: some View {
  if perfilAtual == nil {
   TelaPerfis(perfis: $perfis) { perfil in perfilAtual = perfil }
  } else {
  ZStack {
   Circle().fill(LinearGradient(colors: perfil.cores,
    startPoint: .topLeading, endPoint: .bottomTrailing))
   Text(String(perfil.nome.prefix(1)).uppercased())
    .font(.system(size: tamanho * 0.44, weight: .bold)).foregroundStyle(.white)
  }
  .frame(width: tamanho, height: tamanho)
  .overlay(Circle().stroke(.white.opacity(0.35), lineWidth: 2))
  .shadow(color: .black.opacity(0.5), radius: 10, y: 6)
 }
}
struct TelaPerfis: View {
 @Binding var perfis: [Perfil]
 var aoEscolher: (Perfil) -> Void
 @State private var criando = false
 @State private var nome = ""
 @State private var cor = 0
 var body: some View {
  if perfilAtual == nil {
   TelaPerfis(perfis: $perfis) { perfil in perfilAtual = perfil }
  } else {
  ZStack {
   LinearGradient(colors: [Color(red:0.05,green:0.05,blue:0.12), .black],
    startPoint: .top, endPoint: .bottom).ignoresSafeArea()
   VStack(spacing: 34) {
    VStack(spacing: 4) {
     Text("HaySound").font(.largeTitle.bold()).foregroundStyle(.white)
     Text("Quem vai ouvir?").foregroundStyle(.white.opacity(0.75))
    }
    ScrollView(.horizontal, showsIndicators: false) {
     HStack(spacing: 26) {
      VStack(spacing: 10) {
       Button { criando = true } label: {
        ZStack {
         Circle().fill(.white.opacity(0.14))
         Image(systemName: "plus").font(.title.bold()).foregroundStyle(.white)
        }.frame(width: 92, height: 92)
       }
       Text("Adicionar usuário").font(.caption).foregroundStyle(.white.opacity(0.8))
      }
      ForEach(perfis) { perfil in
       VStack(spacing: 10) {
        Button { aoEscolher(perfil) } label: { BolhaPerfil(perfil: perfil) }
        Text(perfil.nome).font(.caption.bold()).foregroundStyle(.white)
       }
      }
     }.padding(.horizontal, 30)
    }
    Text("© H4YZ1N · @XzFelipeZs").font(.caption2).foregroundStyle(.white.opacity(0.55))
   }
  }
  .statusBarHidden(true)
  .sheet(isPresented: $criando) {
   VStack(spacing: 20) {
    Text("Novo perfil").font(.title2.bold())
    BolhaPerfil(perfil: Perfil(nome: nome.isEmpty ? "?" : nome, cor: cor), tamanho: 110)
    TextField("Seu nome", text: $nome)
     .textFieldStyle(.roundedBorder).autocorrectionDisabled()
    HStack(spacing: 12) {
     ForEach(0..<6, id: \.self) { i in
      Button { cor = i } label: {
       BolhaPerfil(perfil: Perfil(nome: nome.isEmpty ? "H" : nome, cor: i), tamanho: 44)
        .overlay(Circle().stroke(cor == i ? Color.primary : .clear, lineWidth: 3))
      }
     }
    }
    Button("Criar e entrar") {
     let novo = Perfil(nome: nome.trimmingCharacters(in: .whitespaces).isEmpty
      ? "Player" : nome, cor: cor)
     perfis.append(novo); salvarPerfis(perfis)
     criando = false; nome = ""
     aoEscolher(novo)
    }
    .buttonStyle(.borderedProminent)
   }
   .padding(24)
   .presentationDetents([.medium])
  }
 }
}
