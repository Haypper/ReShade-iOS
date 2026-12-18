import SwiftUI
import PhotosUI
import CoreImage
import CoreImage.CIFilterBuiltins

struct Efeitos {
    var saturacao: Double = 1.2
    var contraste: Double = 1.1
    var brilho: Double = 0.0
    var nitidez: Double = 0.6
    var vinheta: Double = 0.5
    var grao: Double = 0.15
    var temperatura: Double = 6500
    var exposicao: Double = 0.0
}

struct ContentView: View {
    @State private var item: PhotosPickerItem?
    @State private var original: UIImage?
    @State private var processada: UIImage?
    @State private var fx = Efeitos()
    @State private var preset = "Personalizado"
    let ctx = CIContext()
    let presets: [String: Efeitos] = [
        "Cinema": Efeitos(saturacao: 0.9, contraste: 1.25, brilho: -0.02, nitidez: 0.4, vinheta: 0.8, grao: 0.25, temperatura: 5800, exposicao: -0.1),
        "Vibrante / GTA": Efeitos(saturacao: 1.55, contraste: 1.2, brilho: 0.02, nitidez: 0.9, vinheta: 0.35, grao: 0.05, temperatura: 6800, exposicao: 0.1),
        "NaturalVision": Efeitos(saturacao: 1.15, contraste: 1.08, brilho: 0.0, nitidez: 0.7, vinheta: 0.25, grao: 0.0, temperatura: 6500, exposicao: 0.05),
        "Preto e Branco": Efeitos(saturacao: 0.0, contraste: 1.35, brilho: 0.0, nitidez: 0.8, vinheta: 0.7, grao: 0.3, temperatura: 6500, exposicao: 0.0),
        "Cyberpunk Neon": Efeitos(saturacao: 1.8, contraste: 1.3, brilho: 0.0, nitidez: 1.0, vinheta: 0.6, grao: 0.1, temperatura: 4500, exposicao: 0.0)
    ]
    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 16) {
                    if let img = processada ?? original {
                        Image(uiImage: img).resizable().scaledToFit()
                            .cornerRadius(14)
                    } else {
                        RoundedRectangle(cornerRadius: 14).fill(.black.opacity(0.85))
                            .frame(height: 320)
                            .overlay(Text("ReShade iOS\nEscolhe uma foto ou print do jogo")
                                .foregroundColor(.green).multilineTextAlignment(.center).font(.headline))
                    }
                    PhotosPicker(selection: $item, matching: .images) {
                        Label("Escolher foto / print", systemImage: "photo.on.rectangle")
                            .frame(maxWidth: .infinity).padding()
                            .background(Color.green.opacity(0.85)).foregroundColor(.black)
                            .cornerRadius(12).bold()
                    }
                    Picker("Preset", selection: $preset) {
                        Text("Personalizado").tag("Personalizado")
                        ForEach(Array(presets.keys.sorted()), id: \.self) { Text($0).tag($0) }
                    }.pickerStyle(.menu)
                    .onChange(of: preset) { novo in
                        if let p = presets[novo] { fx = p; aplicar() }
                    }
                    slider("Saturacao", $fx.saturacao, 0...2)
                    slider("Contraste", $fx.contraste, 0.5...1.8)
                    slider("Brilho", $fx.brilho, -0.3...0.3)
                    slider("Nitidez (SMAA-like)", $fx.nitidez, 0...2)
                    slider("Vinheta", $fx.vinheta, 0...1.5)
                    slider("Grao de filme", $fx.grao, 0...0.6)
                    slider("Exposicao", $fx.exposicao, -1...1)
                    if let img = processada {
                        ShareLink(item: Image(uiImage: img), preview: SharePreview("ReShade iOS", image: Image(uiImage: img))) {
                            Label("Salvar / Compartilhar", systemImage: "square.and.arrow.down")
                                .frame(maxWidth: .infinity).padding()
                                .background(Color.blue).foregroundColor(.white).cornerRadius(12).bold()
                        }
                    }
                    Text("Efeitos em tempo real com Metal/CoreImage: cor, contraste, nitidez, vinheta, grao e temperatura, igual aos shaders do ReShade. O iOS nao permite injetar dentro de outros jogos, entao o app processa foto, print e video exportado.")
                        .font(.footnote).foregroundColor(.secondary)
                }.padding()
            }
            .navigationTitle("ReShade iOS")
            .preferredColorScheme(.dark)
            .onChange(of: item) { novo in
                Task {
                    if let data = try? await novo?.loadTransferable(type: Data.self),
                       let ui = UIImage(data: data) {
                        original = ui; aplicar()
                    }
                }
            }
        }
    }
    func slider(_ nome: String, _ valor: Binding<Double>, _ faixa: ClosedRange<Double>) -> some View {
        VStack(alignment: .leading) {
            HStack { Text(nome); Spacer(); Text(String(format: "%.2f", valor.wrappedValue)).monospacedDigit() }
            Slider(value: valor, in: faixa).onChange(of: valor.wrappedValue) { _ in aplicar() }
        }
    }
    func aplicar() {
        guard let original, let ci = CIImage(image: original) else { return }
        var img = ci
        let cor = CIFilter.colorControls()
        cor.inputImage = img; cor.saturation = Float(fx.saturacao)
        cor.contrast = Float(fx.contraste); cor.brightness = Float(fx.brilho)
        img = cor.outputImage ?? img
        let exp = CIFilter.exposureAdjust(); exp.inputImage = img; exp.ev = Float(fx.exposicao)
        img = exp.outputImage ?? img
        let temp = CIFilter.temperatureAndTint(); temp.inputImage = img
        temp.neutral = CIVector(x: CGFloat(fx.temperatura), y: 0)
        temp.targetNeutral = CIVector(x: 6500, y: 0)
        img = temp.outputImage ?? img
        let sharp = CIFilter.sharpenLuminance(); sharp.inputImage = img; sharp.sharpness = Float(fx.nitidez)
        img = sharp.outputImage ?? img
        if fx.grao > 0.01 {
            let noise = CIFilter.randomGenerator()
            if let n = noise.outputImage?.cropped(to: img.extent) {
                let blend = CIFilter.colorMonochrome(); blend.inputImage = n
                blend.color = CIColor(red: 0.5, green: 0.5, blue: 0.5); blend.intensity = 1
                let mix = CIFilter.sourceOverCompositing()
                mix.inputImage = blend.outputImage?.applyingFilter("CIColorMatrix", parameters: [
                    "inputAVector": CIVector(x: 0, y: 0, z: 0, w: CGFloat(fx.grao))])
                mix.backgroundImage = img
                img = mix.outputImage ?? img
            }
        }
        let vig = CIFilter.vignette(); vig.inputImage = img
        vig.intensity = Float(fx.vinheta); vig.radius = Float(max(img.extent.width, img.extent.height) / 2)
        img = vig.outputImage ?? img
        if let cg = ctx.createCGImage(img, from: img.extent) {
            processada = UIImage(cgImage: cg, scale: original.scale, orientation: original.imageOrientation)
        }
    }
}
