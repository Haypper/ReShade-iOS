import SwiftUI
import SceneKit

final class Cena: ObservableObject {
 let scene=SCNScene(); var jogador=SCNNode(); var camera=SCNNode()
 @Published var pontos=0; @Published var mensagem="Explore a cidade, atire nos alvos vermelhos"
 var alvos:[SCNNode]=[]
 init(){ montar() }
 func caixa(_ w:CGFloat,_ h:CGFloat,_ l:CGFloat,_ cor:UIColor,_ x:Float,_ y:Float,_ z:Float)->SCNNode{
  let g=SCNBox(width:w,height:h,length:l,chamferRadius:0.05)
  g.firstMaterial?.diffuse.contents=cor
  let n=SCNNode(geometry:g); n.position=SCNVector3(x,y,z); scene.rootNode.addChildNode(n); return n }
 func montar(){
  scene.background.contents=UIColor(red:0.98,green:0.62,blue:0.35,alpha:1) // pôr do sol
  let sol=SCNNode(); sol.light=SCNLight(); sol.light?.type = .directional
  sol.light?.color=UIColor.orange; sol.eulerAngles=SCNVector3(-0.8,0.6,0); scene.rootNode.addChildNode(sol)
  let amb=SCNNode(); amb.light=SCNLight(); amb.light?.type = .ambient
  amb.light?.color=UIColor(white:0.55,alpha:1); scene.rootNode.addChildNode(amb)
  // chão de terra
  let chao=SCNPlane(width:200,height:200); chao.firstMaterial?.diffuse.contents=UIColor(red:0.72,green:0.52,blue:0.32,alpha:1)
  let cn=SCNNode(geometry:chao); cn.eulerAngles.x = -.pi/2; scene.rootNode.addChildNode(cn)
  // rua principal
  _=caixa(8,0.05,120,UIColor(red:0.55,green:0.38,blue:0.22,alpha:1),0,0.03,0)
  // prédios da cidadezinha
  let cores:[UIColor]=[.brown,.orange,.gray,UIColor(red:0.6,green:0.3,blue:0.15,alpha:1)]
  for i in 0..<10{
   let z=Float(i*11-50)
   _=caixa(7,Float.random(in:4...7),8,cores[i%4],-9,2.5,z)
   _=caixa(7,Float.random(in:4...7),8,cores[(i+2)%4],9,2.5,z+5)
   _=caixa(8,0.4,9,UIColor.darkGray,-9,5.6,z) // telhado
   _=caixa(8,0.4,9,UIColor.darkGray,9,5.6,z+5)
  }
  // montanhas e cactos
  for i in 0..<8{
   let cone=SCNCone(topRadius:0,bottomRadius:14,height:16)
   cone.firstMaterial?.diffuse.contents=UIColor(red:0.55,green:0.32,blue:0.25,alpha:1)
   let n=SCNNode(geometry:cone); n.position=SCNVector3(Float(i*26-90),8,-85); scene.rootNode.addChildNode(n)
  }
  for _ in 0..<24{
   let x=Float.random(in:-45...45), z=Float.random(in:-60...60)
   if abs(x)<7 { continue }
   _=caixa(0.5,2.4,0.5,UIColor(red:0.15,green:0.45,blue:0.2,alpha:1),x,1.2,z)
  }
  // cavalo simples + cavaleiro
  jogador=SCNNode(); jogador.position=SCNVector3(0,0,28)
  let corpo=SCNCapsule(capRadius:0.45,height:2.2)
  corpo.firstMaterial?.diffuse.contents=UIColor(red:0.35,green:0.2,blue:0.1,alpha:1)
  let cn2=SCNNode(geometry:corpo); cn2.eulerAngles.x = .pi/2; cn2.position.y=1.25; jogador.addChildNode(cn2)
  let cabeca=SCNBox(width:0.45,height:0.5,length:0.9,chamferRadius:0.1)
  cabeca.firstMaterial?.diffuse.contents=UIColor(red:0.4,green:0.24,blue:0.12,alpha:1)
  let hn=SCNNode(geometry:cabeca); hn.position=SCNVector3(0,1.75,-1.25); jogador.addChildNode(hn)
  for (x,z) in [(-0.3,-0.8),(0.3,-0.8),(-0.3,0.8),(0.3,0.8)] as [(Float,Float)]{
   let p=SCNCylinder(radius:0.11,height:1.1); p.firstMaterial?.diffuse.contents=UIColor.brown
   let pn=SCNNode(geometry:p); pn.position=SCNVector3(x,0.55,z); jogador.addChildNode(pn) }
  let tronco=SCNCapsule(capRadius:0.3,height:1.0)
  tronco.firstMaterial?.diffuse.contents=UIColor(red:0.25,green:0.25,blue:0.35,alpha:1)
  let tn=SCNNode(geometry:tronco); tn.position=SCNVector3(0,2.15,0.1); jogador.addChildNode(tn)
  let chapeu=SCNCylinder(radius:0.42,height:0.08); chapeu.firstMaterial?.diffuse.contents=UIColor.brown
  let chn=SCNNode(geometry:chapeu); chn.position=SCNVector3(0,2.85,0.1); jogador.addChildNode(chn)
  scene.rootNode.addChildNode(jogador)
  camera.camera=SCNCamera(); camera.camera?.zFar=300
  scene.rootNode.addChildNode(camera); seguir()
  novoAlvo(); novoAlvo(); novoAlvo()
 }
 func seguir(){
  let p=jogador.position; let a=jogador.eulerAngles.y
  camera.position=SCNVector3(p.x+sin(a)*9,4.2,p.z+cos(a)*9)
  camera.look(at:SCNVector3(p.x,1.6,p.z))
 }
 func mover(_ frente:Float,_ giro:Float){
  jogador.eulerAngles.y += giro
  let a=jogador.eulerAngles.y
  jogador.position.x -= sin(a)*frente; jogador.position.z -= cos(a)*frente
  jogador.position.x=max(-48,min(48,jogador.position.x))
  jogador.position.z=max(-62,min(62,jogador.position.z))
  seguir()
 }
 func novoAlvo(){
  let e=SCNSphere(radius:0.55); e.firstMaterial?.diffuse.contents=UIColor.red
  let n=SCNNode(geometry:e)
  n.position=SCNVector3(Float.random(in:-14...14),1.4,Float.random(in:-55...20))
  scene.rootNode.addChildNode(n); alvos.append(n)
 }
 func atirar(){
  let p=jogador.position; let a=jogador.eulerAngles.y
  let dir=SCNVector3(-sin(a),0,-cos(a))
  var melhor:SCNNode?; var melhorDist:Float=999
  for alvo in alvos{
   let dx=alvo.position.x-p.x, dz=alvo.position.z-p.z
   let dist=sqrt(dx*dx+dz*dz); if dist>40||dist<0.1{continue}
   let dot=(dx*dir.x+dz*dir.z)/dist
   if dot>0.92 && dist<melhorDist{ melhor=alvo; melhorDist=dist }
  }
  if let alvo=melhor{ alvo.removeFromParentNode(); alvos.removeAll{$0===alvo}
   pontos+=1; mensagem="Acertou! \(pontos) alvo(s)"; novoAlvo() }
  else { mensagem="Errou — mira no alvo vermelho e chega mais perto" }
 }
}

struct Tela: View {
 @StateObject var c=Cena(); @State var timer:Timer?
 var body:some View{
  ZStack{
   SceneView(scene:c.scene,pointOfView:c.camera,options:[]).ignoresSafeArea()
   VStack{
    HStack{ Text("🤠 H4YZ1N Western").bold(); Spacer(); Text("Alvos: \(c.pontos)").bold() }
     .padding().background(.black.opacity(0.35)).foregroundStyle(.white)
    Text(c.mensagem).font(.footnote).padding(6).background(.black.opacity(0.35)).foregroundStyle(.white).cornerRadius(8)
    Spacer()
    HStack{
     VStack(spacing:8){
      botao("▲"){ c.mover(0.7,0) }
      HStack(spacing:8){ botao("◀"){ c.mover(0,0.18) }; botao("▼"){ c.mover(-0.5,0) }; botao("▶"){ c.mover(0,-0.18) } }
     }
     Spacer()
     Button("🔫 ATIRAR"){ c.atirar() }.font(.headline).padding()
      .background(.red.opacity(0.85)).foregroundStyle(.white).cornerRadius(14)
    }.padding()
   }
  }
 }
 func botao(_ t:String,_ acao:@escaping ()->Void)->some View{
  Button(t){ acao() }.font(.title2).frame(width:58,height:52)
   .background(.black.opacity(0.45)).foregroundStyle(.white).cornerRadius(12) }
}

@main struct AppWestern: App { var body:some Scene{ WindowGroup{ Tela() } } }
