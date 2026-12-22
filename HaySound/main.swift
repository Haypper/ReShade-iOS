import SwiftUI
import AVFoundation

struct Musica: Identifiable, Codable {
 var id: Int { trackId }
 let trackId: Int
 let trackName: String
 let artistName: String
 let artworkUrl100: String?
 let previewUrl: String?
 let trackTimeMillis: Int?
}
struct Resposta: Codable { let results: [Musica] }

enum Tema: String, CaseIterable {
 case liquidGlass = "Liquid Glass", neon = "Neon H4YZ1N", escuro = "Escuro", porDoSol = "Pôr do Sol"
 var cores: [Color] {
  switch self {
  case .liquidGlass: return [Color(red:0.55,green:0.8,blue:1), Color(red:0.75,green:0.6,blue:1), Color(red:0.5,green:1,blue:0.85)]
  case .neon: return [Color.black, Color(red:0,green:0.25,blue:0.15), Color(red:0,green:0.1,blue:0.2)]
  case .escuro: return [Color.black, Color(white:0.12)]
  case .porDoSol: return [Color(red:0.9,green:0.35,blue:0.2), Color(red:0.45,green:0.15,blue:0.5)]
  }
 }
 var vidro: Double { self == .liquidGlass ? 0.35 : 0.55 }
}

final class Player: ObservableObject {
 @Published var atual: Musica?
 @Published var tocando = false
 @Published var progresso: Double = 0
 private var av: AVPlayer?
 private var timer: Timer?
 func tocar(_ m: Musica) {
  guard let s = m.previewUrl, let url = URL(string: s) else { return }
  try? AVAudioSession.sharedInstance().setCategory(.playback)
  try? AVAudioSession.sharedInstance().setActive(true)
  av = AVPlayer(url: url); av?.play()
  atual = m; tocando = true; progresso = 0
  timer?.invalidate()
  timer = Timer.scheduledTimer(withTimeInterval: 0.25, repeats: true) { [weak self] _ in
   guard let self, let av = self.av, let item = av.currentItem else { return }
   let dur = item.duration.seconds
   if dur.isFinite && dur > 0 { self.progresso = av.currentTime().seconds / dur }
   if self.progresso >= 0.99 { self.tocando = false }
  }
 }
 func pausarRetomar() {
  guard let av else { return }
  if tocando { av.pause() } else { av.play() }
  tocando.toggle()
 }
 func buscar(_ fracao: Double) {
  guard let av, let item = av.currentItem else { return }
  let dur = item.duration.seconds
  if dur.isFinite { av.seek(to: CMTime(seconds: dur * fracao, preferredTimescale: 600)) }
 }
}

struct Tela: View {
 @StateObject var player = Player()
 @State var busca = "phonk"
 @State var musicas: [Musica] = []
 @State var favoritos: Set<Int> = Set(UserDefaults.standard.array(forKey: "haysound_fav") as? [Int] ?? [])
 @State var tema: Tema = Tema(rawValue: UserDefaults.standard.string(forKey: "haysound_tema") ?? "") ?? .liquidGlass
 @State var carregando = false
 @State var soFavoritos = false

 var lista: [Musica] { soFavoritos ? musicas.filter { favoritos.contains($0.trackId) } : musicas }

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
    List(lista) { m in
     HStack(spacing: 12) {
      AsyncImage(url: URL(string: m.artworkUrl100 ?? "")) { img in
       img.resizable().scaledToFill()
      } placeholder: { Color.white.opacity(0.25) }
      .frame(width: 52, height: 52).cornerRadius(12).clipped()
      VStack(alignment: .leading, spacing: 2) {
       Text(m.trackName).bold().foregroundStyle(.white).lineLimit(1)
       Text(m.artistName).font(.caption).foregroundStyle(.white.opacity(0.85)).lineLimit(1)
      }
      Spacer()
      Button {
       if favoritos.contains(m.trackId) { favoritos.remove(m.trackId) } else { favoritos.insert(m.trackId) }
       UserDefaults.standard.set(Array(favoritos), forKey: "haysound_fav")
      } label: {
       Image(systemName: favoritos.contains(m.trackId) ? "heart.fill" : "heart")
        .foregroundStyle(favoritos.contains(m.trackId) ? .pink : .white)
      }.buttonStyle(.plain)
      Button { player.tocar(m) } label: {
       Image(systemName: "play.circle.fill").font(.title).foregroundStyle(.white)
      }.buttonStyle(.plain)
     }
     .listRowBackground(Color.white.opacity(tema.vidro * 0.7))
    }
    .listStyle(.plain).scrollContentBackground(.hidden)
    if let m = player.atual {
     VStack(spacing: 6) {
      HStack {
       VStack(alignment: .leading, spacing: 1) {
        Text(m.trackName).bold().foregroundStyle(.white).lineLimit(1)
        Text(m.artistName).font(.caption).foregroundStyle(.white.opacity(0.85)).lineLimit(1)
       }
       Spacer()
       Button { player.pausarRetomar() } label: {
        Image(systemName: player.tocando ? "pause.circle.fill" : "play.circle.fill")
         .font(.largeTitle).foregroundStyle(.white)
       }
      }
      Slider(value: Binding(get: { player.progresso }, set: { player.buscar($0) }), in: 0...1)
       .tint(.white)
      Text("Prévia de 30s via catálogo iTunes · tema \(tema.rawValue)")
       .font(.caption2).foregroundStyle(.white.opacity(0.75))
     }
     .padding(12).background(.white.opacity(tema.vidro)).cornerRadius(18)
    }
   }
   .padding()
  }
  .task { await pesquisar() }
 }

 func pesquisar() async {
  let termo = busca.trimmingCharacters(in: .whitespaces)
  guard !termo.isEmpty,
        let q = termo.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed),
        let url = URL(string: "https://itunes.apple.com/search?term=\(q)&media=music&entity=song&limit=50&country=BR")
  else { return }
  carregando = true; defer { carregando = false }
  if let (dados, _) = try? await URLSession.shared.data(from: url),
     let resp = try? JSONDecoder().decode(Resposta.self, from: dados) {
   musicas = resp.results.filter { $0.previewUrl != nil }
  }
 }
}
@main struct AppHaySound: App { var body: some Scene { WindowGroup { Tela() } } }
