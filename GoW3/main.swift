import SwiftUI
import UniformTypeIdentifiers

struct Entrada: Identifiable { let id=UUID(); let nome:String; let tamanho:UInt64; let pasta:Bool }

final class Modelo: ObservableObject {
 @Published var status="Nenhuma ISO importada"
 @Published var entradas:[Entrada]=[]
 @Published var info=""
 func importar(_ url:URL){
  let ok=url.startAccessingSecurityScopedResource(); defer{ if ok{url.stopAccessingSecurityScopedResource()} }
  guard let dados=try? Data(contentsOf:url, options:.mappedIfSafe) else { status="Não consegui ler o arquivo"; return }
  let mb=Double(dados.count)/1_048_576
  status=String(format:"%@ — %.0f MB", url.lastPathComponent, mb)
  entradas=lerISO(dados)
  if entradas.isEmpty { info="Não achei a estrutura ISO9660/PS3 nesse arquivo. Confere se baixou a ISO completa, sem extrair." }
  else { info="ISO lida com sucesso. Estrutura do disco abaixo. O executável do PS3 (EBOOT.BIN, código Cell/SPU) não roda no iPhone — não existe emulador de PS3 pra iOS e o sistema bloqueia o JIT que ele exigiria." }
 }
 func u32le(_ d:Data,_ o:Int)->UInt32{ UInt32(d[o])|UInt32(d[o+1])<<8|UInt32(d[o+2])<<16|UInt32(d[o+3])<<24 }
 func lerISO(_ d:Data)->[Entrada]{
  // Primary Volume Descriptor no setor 16
  let base=16*2048
  guard d.count>base+2048, d[base+1]==0x43, d[base+2]==0x44 else { return [] } // "CD"
  let root=base+156
  let extent=Int(u32le(d,root+2)); let tamanho=Int(u32le(d,root+10))
  return listar(d, setor:extent, bytes:tamanho, nivel:0)
 }
 func listar(_ d:Data,setor:Int,bytes:Int,nivel:Int)->[Entrada]{
  var out:[Entrada]=[]; var pos=setor*2048; let fim=min(pos+bytes,d.count)
  while pos<fim {
   let len=Int(d[pos]); if len==0 { pos=((pos/2048)+1)*2048; continue }
   defer{ }
   let ext=Int(u32le(d,pos+2)); let tam=u32le(d,pos+10); let flags=d[pos+25]
   let nomeLen=Int(d[pos+32])
   var nome=String(bytes:d[(pos+33)..<min(pos+33+nomeLen,d.count)],encoding:.ascii) ?? "?"
   if nome=="\u{00}"||nome=="\u{01}" { pos+=len; continue }
   if let p=nome.firstIndex(of:";"){ nome=String(nome[..<p]) }
   out.append(Entrada(nome:String(repeating:"  ",count:nivel)+nome,tamanho:UInt64(tam),pasta:flags&2 != 0))
   if flags&2 != 0 && nivel<2 { out+=listar(d,setor:ext,bytes:Int(tam),nivel:nivel+1) }
   pos+=len
  }
  return out
 }
}

struct Tela: View {
 @StateObject var m=Modelo(); @State var escolher=false
 var body:some View{
  NavigationStack{
   List{
    Section("God of War III — PS3"){
     Text(m.status).font(.headline)
     Button("Importar ISO do God of War III"){ escolher=true }
     if !m.info.isEmpty{ Text(m.info).font(.footnote).foregroundStyle(.secondary) }
    }
    if !m.entradas.isEmpty{
     Section("Arquivos do disco (\(m.entradas.count))"){
      ForEach(m.entradas){ e in
       HStack{ Text(e.pasta ? "📁" : "📄"); Text(e.nome).font(.system(.footnote,design:.monospaced))
        Spacer(); if !e.pasta{ Text(fmt(e.tamanho)).font(.caption).foregroundStyle(.secondary) } }
      }
     }
    }
    Section("Como jogar de verdade"){
     Text("1. No PC: RPCS3 roda God of War III com essa mesma ISO.\n2. No iPhone: stream do PC/console (Moonlight/Sunshine ou Remote Play) — o jogo roda lá, tu joga aqui com teu controle.\n3. Port nativo igual ao do GTA só existe quando alguém reescreve a engine do jogo; a do God of War III nunca vazou e é fechada da Sony Santa Monica.").font(.footnote)
    }
   }.navigationTitle("H4YZ1N GoW III")
  }
  .fileImporter(isPresented:$escolher,allowedContentTypes:[.data]){ r in
   if case .success(let u)=r { m.importar(u) } }
 }
 func fmt(_ b:UInt64)->String{
  if b>1_073_741_824{ return String(format:"%.1f GB",Double(b)/1_073_741_824) }
  if b>1_048_576{ return String(format:"%.0f MB",Double(b)/1_048_576) }
  return "\(b/1024) KB" }
}

@main struct AppGoW: App { var body:some Scene{ WindowGroup{ Tela() } } }
