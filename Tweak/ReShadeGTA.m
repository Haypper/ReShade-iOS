#import <UniformTypeIdentifiers/UniformTypeIdentifiers.h>
// ReShadeGTA v7.1 H4YZ1N - corrige FPS/dinamica/autoTemp/motion/screenshot/perfis da v7
// ReShadeGTA v5 H4YZ1N - painel rolavel (landscape) + fix crash Personalizado
// ReShadeGTA v3 H4YZ1N - hook Metal pro GTA V Port
// Correcao da v2: a textura do drawable NAO tem MTLTextureUsageShaderWrite
// (framebufferOnly=NO libera shaderRead, nao escrita), entao o compute
// read_write da v2 nao pegava no frame. A v3 copia o frame pra uma textura
// intermediaria e desenha de volta no drawable com fragment shader
// (render target, que e o uso que o drawable aceita).
#import <Foundation/Foundation.h>
#import <UIKit/UIKit.h>
#import <Metal/Metal.h>
#import <QuartzCore/CAMetalLayer.h>
#import <objc/runtime.h>
#import <GameController/GameController.h>
#import <Photos/Photos.h>

static float gSat=1.55f,gCon=1.2f,gVig=0.35f,gGrao=0.05f;
static float gBri=0.0f,gExp=0.0f,gNit=0.5f,gTempF=0.0f;
static float gCroma=0.0f,gBloom=0.0f,gGamma=1.0f,gSplit=0.0f; static BOOL gPerf=NO;
static float gFxaa=0.0f,gMotion=0.0f,gDof=0.0f,gPretos=0.0f;
static BOOL gMostrarFPS=YES,gDinamica=NO,gAutoTemp=NO; static float gEscala=1.0f;
static double gJanelaInicio=0; static long gJanelaFrames=0; static float gFPSAtual=0;
static BOOL gDinamicaSkip=NO; static float gTempAuto=0.0f;
static id<MTLTexture> gPrev=nil; static UILabel *gFPSLabel=nil;
static int gPreset=3; static long gFrames=0;
static const char *kNomes[]={"OFF","Cinema","NaturalVision","Vibrante/GTA","Cyberpunk Neon","Preto e Branco"};
static const float kPresets[][4]={{1,1,0,0},{0.9,1.25,0.8,0.25},{1.15,1.08,0.25,0},{1.55,1.2,0.35,0.05},{1.8,1.3,0.6,0.1},{0,1.35,0.7,0.3}};
static id<MTLRenderPipelineState> gPipe=nil;
static id<MTLSamplerState> gSampler=nil;
static id<MTLTexture> gTemp=nil;
static MTLPixelFormat gFormato=MTLPixelFormatInvalid;
static UIButton *gBotao=nil;
static const char *nomePreset(void){ return (gPreset>=0&&gPreset<6)?kNomes[gPreset]:"Personalizado"; }
static float clampf(float v,float a,float b){ return v<a?a:(v>b?b:v); }

static NSString *kShader=@
"#include <metal_stdlib>\nusing namespace metal;\n"
"struct VSOut{ float4 pos [[position]]; float2 uv; };\n"
"vertex VSOut rs_vs(uint vid [[vertex_id]]){\n"
" float2 p=float2((vid<<1)&2, vid&2); VSOut o;\n"
" o.pos=float4(p*2.0-1.0,0.0,1.0); o.uv=float2(p.x,1.0-p.y); return o; }\n"
"fragment float4 rs_fs(VSOut in [[stage_in]],"
" texture2d<float> tex [[texture(0)]], sampler s [[sampler(0)]],"
" constant float4 &p [[buffer(0)]], constant float &tempo [[buffer(1)]], constant float4 &q [[buffer(2)]], constant float4 &r [[buffer(3)]], constant float4 &t [[buffer(4)]], texture2d<float> prev [[texture(1)]]){\n"
" float4 c=tex.sample(s,in.uv); float4 orig=c;\n"
" float2 dir=(in.uv-0.5)*r.x*0.02; c.r=tex.sample(s,in.uv+dir).r; c.b=tex.sample(s,in.uv-dir).b;\n"
" float luma=dot(c.rgb,float3(0.299,0.587,0.114));\n"
" c.rgb=mix(float3(luma),c.rgb,p.x); c.rgb=(c.rgb-0.5)*p.y+0.5;\n"
" c.rgb*=1.0-p.z*smoothstep(0.45,0.95,distance(in.uv,float2(0.5)));\n"
" c.rgb=c.rgb*exp2(q.y)+q.x; c.r+=q.w*0.08; c.b-=q.w*0.08;\n"
" float3 blur=tex.sample(s,in.uv+float2(0.0015,0)).rgb+tex.sample(s,in.uv-float2(0.0015,0)).rgb+tex.sample(s,in.uv+float2(0,0.0015)).rgb+tex.sample(s,in.uv-float2(0,0.0015)).rgb;\n"
" c.rgb+=(c.rgb-blur*0.25)*q.z;\n"
" float3 glow=blur*0.25; c.rgb+=max(glow-0.55,0.0)*r.y*1.6;\n"
" c.rgb=pow(clamp(c.rgb,0.0,1.0),float3(1.0/max(r.z,0.2)));\n"
" c.rgb=mix(c.rgb,blur*0.25,t.x*0.6);\n"
" float3 anterior=prev.sample(s,in.uv).rgb; c.rgb=mix(c.rgb,anterior,t.y*0.7);\n"
" c.rgb=mix(c.rgb,blur*0.25,t.z*smoothstep(0.35,0.9,distance(in.uv,float2(0.5))));\n"
" c.rgb=clamp((c.rgb-t.w*0.15)/max(1.0-t.w*0.15,0.5),0.0,1.0);\n"
" if(r.w>0.01 && in.uv.x<r.w) c=orig;\n"
" float n=fract(sin(dot(in.uv*float2(1920.0,1080.0)+tempo,float2(12.9898,78.233)))*43758.5453);\n"
" c.rgb+=(n-0.5)*p.w; return float4(clamp(c.rgb,0.0,1.0),c.a); }\n";

static BOOL preparar(id<MTLDevice> dev, MTLPixelFormat formato){
 if(gPipe && gFormato==formato) return YES;
 NSError *e=nil;
 id<MTLLibrary> lib=[dev newLibraryWithSource:kShader options:nil error:&e];
 if(!lib) return NO;
 MTLRenderPipelineDescriptor *d=[MTLRenderPipelineDescriptor new];
 d.vertexFunction=[lib newFunctionWithName:@"rs_vs"];
 d.fragmentFunction=[lib newFunctionWithName:@"rs_fs"];
 d.colorAttachments[0].pixelFormat=formato;
 gPipe=[dev newRenderPipelineStateWithDescriptor:d error:&e];
 if(!gPipe) return NO;
 gFormato=formato;
 if(!gSampler){
  MTLSamplerDescriptor *sd=[MTLSamplerDescriptor new];
  sd.minFilter=MTLSamplerMinMagFilterLinear;
  sd.magFilter=MTLSamplerMinMagFilterLinear;
  sd.sAddressMode=MTLSamplerAddressModeClampToEdge;
  sd.tAddressMode=MTLSamplerAddressModeClampToEdge;
  gSampler=[dev newSamplerStateWithDescriptor:sd];
 }
 return gSampler!=nil;
}

static BOOL prepararTemp(id<MTLDevice> dev, id<MTLTexture> tex){
 if(gTemp && gTemp.width==tex.width && gTemp.height==tex.height
    && gTemp.pixelFormat==tex.pixelFormat) return YES;
 MTLTextureDescriptor *d=[MTLTextureDescriptor
  texture2DDescriptorWithPixelFormat:tex.pixelFormat
  width:tex.width height:tex.height mipmapped:NO];
 d.usage=MTLTextureUsageShaderRead|MTLTextureUsageShaderWrite|MTLTextureUsageRenderTarget;
 d.storageMode=MTLStorageModeShared;
 gTemp=[dev newTextureWithDescriptor:d];
 return gTemp!=nil;
}

static BOOL prepararPrev(id<MTLDevice> dev, id<MTLTexture> tex){
 if(gPrev && gPrev.width==tex.width && gPrev.height==tex.height
    && gPrev.pixelFormat==tex.pixelFormat) return YES;
 MTLTextureDescriptor *d=[MTLTextureDescriptor
  texture2DDescriptorWithPixelFormat:tex.pixelFormat
  width:tex.width height:tex.height mipmapped:NO];
 d.usage=MTLTextureUsageShaderRead|MTLTextureUsageShaderWrite;
 d.storageMode=MTLStorageModeShared;
 gPrev=[dev newTextureWithDescriptor:d];
 return gPrev!=nil;
}
static void contarFPS(void){
 double agora=[NSDate timeIntervalSinceReferenceDate];
 if(gJanelaInicio==0) gJanelaInicio=agora;
 gJanelaFrames++;
 double dt=agora-gJanelaInicio;
 if(dt>=0.5){
  gFPSAtual=(float)(gJanelaFrames/dt); gJanelaFrames=0; gJanelaInicio=agora;
  if(gDinamica){ if(gFPSAtual<25) gDinamicaSkip=YES; else if(gFPSAtual>28) gDinamicaSkip=NO; }
  else gDinamicaSkip=NO;
  if(gAutoTemp){ NSDateComponents *c=[[NSCalendar currentCalendar]
    components:NSCalendarUnitHour|NSCalendarUnitMinute fromDate:[NSDate date]];
   float h=c.hour+c.minute/60.0f; // dia quente, noite fria (horario do relogio)
   gTempAuto=(h>=6&&h<18)?0.35f:-0.35f; }
  float fps=gFPSAtual; BOOL mostrar=gMostrarFPS;
  dispatch_async(dispatch_get_main_queue(),^{
   if(gFPSLabel){ gFPSLabel.hidden=!mostrar;
    gFPSLabel.text=[NSString stringWithFormat:@"%.0f FPS",fps]; }});
 }
}
static void processar(id cb_, id drawable){
 if(!drawable) return;
 contarFPS();
 if(gPreset==0) return;
 static int salto=0; if((gPerf||gDinamicaSkip) && (++salto%2)) return;
 @autoreleasepool{
  id<MTLTexture> tex=nil;
  if([drawable respondsToSelector:@selector(texture)]) tex=[drawable texture];
  id<MTLCommandBuffer> cb=(id<MTLCommandBuffer>)cb_;
  if(!tex||!preparar(cb.device,tex.pixelFormat)||!prepararTemp(cb.device,tex)) return;
  // 1) copia o frame do drawable pra textura intermediaria
  id<MTLBlitCommandEncoder> blit=[cb blitCommandEncoder];
  [blit copyFromTexture:tex sourceSlice:0 sourceLevel:0
    sourceOrigin:MTLOriginMake(0,0,0)
    sourceSize:MTLSizeMake(tex.width,tex.height,1)
    toTexture:gTemp destinationSlice:0 destinationLevel:0
    destinationOrigin:MTLOriginMake(0,0,0)];
  [blit endEncoding];
  // 2) desenha de volta no drawable aplicando o preset (fragment shader)
  MTLRenderPassDescriptor *rp=[MTLRenderPassDescriptor renderPassDescriptor];
  rp.colorAttachments[0].texture=tex;
  rp.colorAttachments[0].loadAction=MTLLoadActionDontCare;
  rp.colorAttachments[0].storeAction=MTLStoreActionStore;
  id<MTLRenderCommandEncoder> enc=[cb renderCommandEncoderWithDescriptor:rp];
  [enc setRenderPipelineState:gPipe];
  [enc setFragmentTexture:gTemp atIndex:0];
  [enc setFragmentSamplerState:gSampler atIndex:0];
  float p[4]={gSat,gCon,gVig,gGrao}; float q[4]={gBri,gExp,gNit,gAutoTemp?gTempAuto:gTempF}; float r[4]={gCroma,gBloom,gGamma,gSplit}; float t[4]={gFxaa,gMotion,gDof,gPretos};
  float tempo=(float)fmod([NSDate timeIntervalSinceReferenceDate],1000.0);
  [enc setFragmentBytes:p length:sizeof(p) atIndex:0];
  [enc setFragmentBytes:&tempo length:sizeof(tempo) atIndex:1];
  [enc setFragmentBytes:q length:sizeof(q) atIndex:2];
  [enc setFragmentBytes:r length:sizeof(r) atIndex:3];
  [enc setFragmentBytes:t length:sizeof(t) atIndex:4];
  [enc setFragmentTexture:(gPrev?:gTemp) atIndex:1];
  [enc drawPrimitives:MTLPrimitiveTypeTriangle vertexStart:0 vertexCount:3];
  [enc endEncoding];
  if(gMotion>0.01 && prepararPrev(cb.device,tex)){
   id<MTLBlitCommandEncoder> b2=[cb blitCommandEncoder];
   [b2 copyFromTexture:gTemp sourceSlice:0 sourceLevel:0
     sourceOrigin:MTLOriginMake(0,0,0)
     sourceSize:MTLSizeMake(tex.width,tex.height,1)
     toTexture:gPrev destinationSlice:0 destinationLevel:0
     destinationOrigin:MTLOriginMake(0,0,0)];
   [b2 endEncoding]; }
  gFrames++;
  if(gFrames%60==0 && gBotao) dispatch_async(dispatch_get_main_queue(),^{
   [gBotao setTitle:[NSString stringWithFormat:@"ReShade: %s (%ld)",nomePreset(),gFrames]
           forState:UIControlStateNormal];});
 }
}

static void (*o1)(id,SEL,id)=NULL;
static void n1(id s,SEL c,id d){ processar(s,d); o1(s,c,d); }
static void (*o2)(id,SEL,id,double)=NULL;
static void n2(id s,SEL c,id d,double t){ processar(s,d); o2(s,c,d,t); }
static void (*o3)(id,SEL,id,double)=NULL;
static void n3(id s,SEL c,id d,double t){ processar(s,d); o3(s,c,d,t); }
static id (*oNext)(id,SEL)=NULL;
static id nNext(id s,SEL c){
 CAMetalLayer *l=(CAMetalLayer*)s;
 if(l.framebufferOnly) l.framebufferOnly=NO;
 return oNext(s,c);
}


static UIView *gPainel=nil;
static NSMutableArray *gSliders=nil;
static void aplicarPreset(int i);
static void salvar(void){
 NSUserDefaults *d=[NSUserDefaults standardUserDefaults];
 [d setFloat:gSat forKey:@"rs_sat"];[d setFloat:gCon forKey:@"rs_con"];
 [d setFloat:gVig forKey:@"rs_vig"];[d setFloat:gGrao forKey:@"rs_grao"];
 [d setFloat:gBri forKey:@"rs_bri"];[d setFloat:gExp forKey:@"rs_exp"];
 [d setFloat:gNit forKey:@"rs_nit"];[d setFloat:gTempF forKey:@"rs_temp"];
 [d setFloat:gCroma forKey:@"rs_croma"];[d setFloat:gBloom forKey:@"rs_bloom"];[d setFloat:gGamma forKey:@"rs_gamma"];
 [d setFloat:gSplit forKey:@"rs_split"];[d setFloat:gFxaa forKey:@"rs_fxaa"];
 [d setFloat:gMotion forKey:@"rs_motion"];[d setFloat:gDof forKey:@"rs_dof"];
 [d setFloat:gPretos forKey:@"rs_pretos"];
 [d setBool:gPerf forKey:@"rs_perf"];[d setBool:gMostrarFPS forKey:@"rs_fps"];
 [d setBool:gDinamica forKey:@"rs_dinamica"];[d setBool:gAutoTemp forKey:@"rs_autotemp"];
 [d setInteger:gPreset forKey:@"rs_preset"]; [d synchronize];
}
static void carregar(void){
 NSUserDefaults *d=[NSUserDefaults standardUserDefaults];
 if([d objectForKey:@"rs_sat"]){ gSat=[d floatForKey:@"rs_sat"];gCon=[d floatForKey:@"rs_con"];
  gVig=[d floatForKey:@"rs_vig"];gGrao=[d floatForKey:@"rs_grao"];gBri=[d floatForKey:@"rs_bri"];
  gExp=[d floatForKey:@"rs_exp"];gNit=[d floatForKey:@"rs_nit"];gTempF=[d floatForKey:@"rs_temp"];
  gPreset=(int)[d integerForKey:@"rs_preset"];
  if([d objectForKey:@"rs_croma"]){gCroma=[d floatForKey:@"rs_croma"];gBloom=[d floatForKey:@"rs_bloom"];gGamma=[d floatForKey:@"rs_gamma"];}
  if([d objectForKey:@"rs_fxaa"]){gSplit=[d floatForKey:@"rs_split"];gFxaa=[d floatForKey:@"rs_fxaa"];
   gMotion=[d floatForKey:@"rs_motion"];gDof=[d floatForKey:@"rs_dof"];gPretos=[d floatForKey:@"rs_pretos"];}
  if([d objectForKey:@"rs_fps"]){gPerf=[d boolForKey:@"rs_perf"];gMostrarFPS=[d boolForKey:@"rs_fps"];
   gDinamica=[d boolForKey:@"rs_dinamica"];gAutoTemp=[d boolForKey:@"rs_autotemp"];} }
}
static float lerChave(NSString *txt, NSArray *chaves, float atual){
 for(NSString *linha in [txt componentsSeparatedByCharactersInSet:[NSCharacterSet newlineCharacterSet]]){
  NSString *l=[[linha lowercaseString] stringByTrimmingCharactersInSet:[NSCharacterSet whitespaceCharacterSet]];
  if([l hasPrefix:@";"]||[l hasPrefix:@"#"]||[l hasPrefix:@"["]) continue;
  NSRange eq=[l rangeOfString:@"="]; if(eq.location==NSNotFound) continue;
  NSString *chave=[[l substringToIndex:eq.location] stringByTrimmingCharactersInSet:[NSCharacterSet whitespaceCharacterSet]];
  for(NSString *k in chaves) if([chave isEqualToString:k]||[chave hasSuffix:[@"." stringByAppendingString:k]]){
   NSString *v=[[[l substringFromIndex:eq.location+1] componentsSeparatedByString:@";"] firstObject];
   v=[v stringByReplacingOccurrencesOfString:@"," withString:@"."];
   return [v floatValue]; } }
 return atual;
}
static NSString *importarPreset(void){
 // procura preset ReShade/ENB nos Documents do jogo
 NSString *docs=[NSSearchPathForDirectoriesInDomains(NSDocumentDirectory,NSUserDomainMask,YES) firstObject];
 NSArray *nomes=@[@"reshade-preset.ini",@"ReShadePreset.ini",@"enbseries.ini",@"preset.ini",@"reshade.ini"];
 for(NSString *n in nomes){
  NSString *path=[docs stringByAppendingPathComponent:n];
  NSString *txt=[NSString stringWithContentsOfFile:path encoding:NSUTF8StringEncoding error:nil];
  if(!txt) continue;
  gSat=clampf(lerChave(txt,@[@"saturation",@"saturacao",@"color_saturation"],gSat),0,2);
  gCon=clampf(lerChave(txt,@[@"contrast",@"contraste"],gCon),0.5,1.8);
  gBri=lerChave(txt,@[@"brightness",@"brilho"],gBri);
  if(gBri>0.3) gBri=(gBri-1.0)*0.2; // ENB usa ~1.0, slider usa -0.3..0.3
  gBri=clampf(gBri,-0.3,0.3);
  gVig=clampf(lerChave(txt,@[@"vignette",@"vinheta"],gVig),0,1.5);
  gGrao=clampf(lerChave(txt,@[@"grain",@"grao",@"filmgrain"],gGrao),0,0.6);
  gExp=lerChave(txt,@[@"exposure",@"exposicao"],gExp);
  if(gExp>1) gExp=log2f(gExp); // ENB exposicao multiplicativa
  gExp=clampf(gExp,-1,1);
  gNit=clampf(lerChave(txt,@[@"sharpness",@"nitidez",@"sharpen"],gNit),0,2);
  gTempF=clampf(lerChave(txt,@[@"temperature",@"temperatura",@"temp"],gTempF),-1,1);
  gPreset=6; salvar();
  return [NSString stringWithFormat:@"Importado: %@",n];
 }
 return @"Nenhum preset em Documents";
}
@interface RSPainel : NSObject <UIDocumentPickerDelegate> @end
@implementation RSPainel
+ (instancetype)shared{ static RSPainel *i; static dispatch_once_t t; dispatch_once(&t,^{i=[RSPainel new];}); return i; }
- (void)sliderMudou:(UISlider*)sl{
 float v=sl.value;
 switch(sl.tag){case 0:gSat=v;break;case 1:gCon=v;break;case 2:gBri=v;break;case 3:gExp=v;break;
  case 4:gVig=v;break;case 5:gGrao=v;break;case 6:gNit=v;break;case 7:gTempF=v;break;
  case 8:gCroma=v;break;case 9:gBloom=v;break;case 10:gGamma=v;break;case 11:gSplit=v;break;
  case 12:gFxaa=v;break;case 13:gMotion=v;break;case 14:gDof=v;break;case 15:gPretos=v;break;}
 gPreset=6; salvar();
}
- (void)presetTocou:(UIButton*)b{ aplicarPreset((int)b.tag); [self sincronizar]; }
- (void)importarTocou{
 UIViewController *root=nil;
 for(UIWindowScene *s in UIApplication.sharedApplication.connectedScenes)
  for(UIWindow *w in s.windows) if(w.isKeyWindow) root=w.rootViewController;
 while(root.presentedViewController) root=root.presentedViewController;
 UIDocumentPickerViewController *dp=[[UIDocumentPickerViewController alloc]
  initForOpeningContentTypes:@[UTTypeItem] asCopy:YES];
 dp.delegate=self; [root presentViewController:dp animated:YES completion:nil];
}
- (void)documentPicker:(UIDocumentPickerViewController*)c didPickDocumentsAtURLs:(NSArray<NSURL*>*)urls{
 NSURL *u=urls.firstObject; if(!u) return;
 NSString *docs=[NSSearchPathForDirectoriesInDomains(NSDocumentDirectory,NSUserDomainMask,YES) firstObject];
 NSString *dest=[docs stringByAppendingPathComponent:@"reshade-preset.ini"];
 [[NSFileManager defaultManager] removeItemAtPath:dest error:nil];
 [[NSFileManager defaultManager] copyItemAtURL:u toURL:[NSURL fileURLWithPath:dest] error:nil];
 importarPreset(); [self sincronizar];
}
- (void)perfTocou:(UIButton*)b{ gPerf=!gPerf;
 [b setTitle:gPerf?@"Modo performance: LIGADO":@"Modo performance (metade dos frames)" forState:UIControlStateNormal]; }
- (void)resetTocou{ aplicarPreset(2); gCroma=0;gBloom=0;gGamma=1;gSplit=0;gFxaa=0;gMotion=0;gDof=0;gPretos=0; salvar(); [self sincronizar]; }
- (void)exportarTocou{
 NSString *ini=[NSString stringWithFormat:
  @"[H4YZ1N ReShade]\nSaturation=%.3f\nContrast=%.3f\nBrightness=%.3f\nExposure=%.3f\nVignette=%.3f\nGrain=%.3f\nSharpness=%.3f\nTemperature=%.3f\nChromaticAberration=%.3f\nBloom=%.3f\nGamma=%.3f\n",
  gSat,gCon,gBri,gExp,gVig,gGrao,gNit,gTempF,gCroma,gBloom,gGamma];
 NSString *docs=[NSSearchPathForDirectoriesInDomains(NSDocumentDirectory,NSUserDomainMask,YES) firstObject];
 NSString *path=[docs stringByAppendingPathComponent:@"meu-preset-reshade.ini"];
 [ini writeToFile:path atomically:YES encoding:NSUTF8StringEncoding error:nil];
 UIViewController *root=nil;
 for(UIWindowScene *sc in UIApplication.sharedApplication.connectedScenes)
  for(UIWindow *w in sc.windows) if(w.isKeyWindow) root=w.rootViewController;
 while(root.presentedViewController) root=root.presentedViewController;
 UIActivityViewController *share=[[UIActivityViewController alloc]
  initWithActivityItems:@[[NSURL fileURLWithPath:path]] applicationActivities:nil];
 [root presentViewController:share animated:YES completion:nil];
}
- (void)fpsTocou:(UIButton*)b{ gMostrarFPS=!gMostrarFPS; salvar();
 if(gFPSLabel) gFPSLabel.hidden=!gMostrarFPS;
 [b setTitle:gMostrarFPS?@"FPS na tela: LIGADO":@"FPS na tela: desligado" forState:UIControlStateNormal]; }
- (void)dinamicaTocou:(UIButton*)b{ gDinamica=!gDinamica; if(!gDinamica) gDinamicaSkip=NO; salvar();
 [b setTitle:gDinamica?@"Resolucao dinamica auto: LIGADA":@"Resolucao dinamica auto" forState:UIControlStateNormal]; }
- (void)autoTempTocou:(UIButton*)b{ gAutoTemp=!gAutoTemp; salvar();
 [b setTitle:gAutoTemp?@"Temperatura auto dia/noite: LIGADA":@"Temperatura auto dia/noite" forState:UIControlStateNormal]; }
- (void)screenshotTocou{
 if(!gTemp||!gPipe) return;
 id<MTLDevice> dev=gTemp.device; NSUInteger w=gTemp.width,h=gTemp.height;
 MTLTextureDescriptor *d=[MTLTextureDescriptor
  texture2DDescriptorWithPixelFormat:gTemp.pixelFormat width:w height:h mipmapped:NO];
 d.usage=MTLTextureUsageRenderTarget|MTLTextureUsageShaderRead;
 d.storageMode=MTLStorageModeShared;
 id<MTLTexture> shot=[dev newTextureWithDescriptor:d]; if(!shot) return;
 id<MTLCommandBuffer> cb=[dev newCommandQueue].commandBuffer;
 MTLRenderPassDescriptor *rp=[MTLRenderPassDescriptor renderPassDescriptor];
 rp.colorAttachments[0].texture=shot;
 rp.colorAttachments[0].loadAction=MTLLoadActionDontCare;
 rp.colorAttachments[0].storeAction=MTLStoreActionStore;
 id<MTLRenderCommandEncoder> enc=[cb renderCommandEncoderWithDescriptor:rp];
 [enc setRenderPipelineState:gPipe];
 [enc setFragmentTexture:gTemp atIndex:0];
 [enc setFragmentSamplerState:gSampler atIndex:0];
 float p[4]={gSat,gCon,gVig,gGrao}; float q[4]={gBri,gExp,gNit,gAutoTemp?gTempAuto:gTempF};
 float r[4]={gCroma,gBloom,gGamma,gSplit}; float t[4]={gFxaa,gMotion,gDof,gPretos};
 float tempo=0;
 [enc setFragmentBytes:p length:sizeof(p) atIndex:0];
 [enc setFragmentBytes:&tempo length:sizeof(tempo) atIndex:1];
 [enc setFragmentBytes:q length:sizeof(q) atIndex:2];
 [enc setFragmentBytes:r length:sizeof(r) atIndex:3];
 [enc setFragmentBytes:t length:sizeof(t) atIndex:4];
 [enc setFragmentTexture:(gPrev?:gTemp) atIndex:1];
 [enc drawPrimitives:MTLPrimitiveTypeTriangle vertexStart:0 vertexCount:3];
 [enc endEncoding]; [cb commit]; [cb waitUntilCompleted];
 NSMutableData *data=[NSMutableData dataWithLength:w*h*4];
 [shot getBytes:data.mutableBytes bytesPerRow:w*4
   fromRegion:MTLRegionMake2D(0,0,w,h) mipmapLevel:0];
 BOOL bgra=(gTemp.pixelFormat==MTLPixelFormatBGRA8Unorm||gTemp.pixelFormat==MTLPixelFormatBGRA8Unorm_sRGB);
 CGColorSpaceRef cs=CGColorSpaceCreateDeviceRGB();
 CGContextRef ctx=CGBitmapContextCreate(data.mutableBytes,w,h,8,w*4,cs,
   bgra?(kCGImageAlphaPremultipliedFirst|kCGBitmapByteOrder32Little)
       :(kCGImageAlphaPremultipliedLast|kCGBitmapByteOrder32Big));
 CGImageRef img=CGBitmapContextCreateImage(ctx);
 UIImage *ui=[UIImage imageWithCGImage:img];
 CGImageRelease(img); CGContextRelease(ctx); CGColorSpaceRelease(cs);
 if(!ui) return;
 NSString *docs=[NSSearchPathForDirectoriesInDomains(NSDocumentDirectory,NSUserDomainMask,YES) firstObject];
 NSString *path=[docs stringByAppendingPathComponent:@"reshade-screenshot.png"];
 [UIImagePNGRepresentation(ui) writeToFile:path atomically:YES];
 UIViewController *root=nil;
 for(UIWindowScene *sc in UIApplication.sharedApplication.connectedScenes)
  for(UIWindow *win in sc.windows) if(win.isKeyWindow) root=win.rootViewController;
 while(root.presentedViewController) root=root.presentedViewController;
 UIActivityViewController *share=[[UIActivityViewController alloc]
  initWithActivityItems:@[[NSURL fileURLWithPath:path]] applicationActivities:nil];
 [root presentViewController:share animated:YES completion:nil];
}
- (NSArray*)valoresAtuais{ return @[@(gSat),@(gCon),@(gBri),@(gExp),@(gVig),@(gGrao),@(gNit),@(gTempF),
  @(gCroma),@(gBloom),@(gGamma),@(gFxaa),@(gMotion),@(gDof),@(gPretos),@(gSplit)]; }
- (void)perfilSalvar:(UILongPressGestureRecognizer*)g{
 if(g.state!=UIGestureRecognizerStateBegan) return;
 int slot=(int)g.view.tag-4;
 [[NSUserDefaults standardUserDefaults] setObject:[self valoresAtuais]
   forKey:[NSString stringWithFormat:@"rs_perfil%d",slot]];
}
- (void)perfilTocou:(UIButton*)b{
 int slot=(int)b.tag-4;
 NSArray *v=[[NSUserDefaults standardUserDefaults]
   arrayForKey:[NSString stringWithFormat:@"rs_perfil%d",slot]];
 if(v.count<15) return;
 gSat=[v[0] floatValue];gCon=[v[1] floatValue];gBri=[v[2] floatValue];gExp=[v[3] floatValue];
 gVig=[v[4] floatValue];gGrao=[v[5] floatValue];gNit=[v[6] floatValue];gTempF=[v[7] floatValue];
 gCroma=[v[8] floatValue];gBloom=[v[9] floatValue];gGamma=[v[10] floatValue];
 gFxaa=[v[11] floatValue];gMotion=[v[12] floatValue];gDof=[v[13] floatValue];gPretos=[v[14] floatValue];
 if(v.count>15) gSplit=[v[15] floatValue];
 gPreset=6; salvar(); [self sincronizar];
}
- (void)fechar{ gPainel.hidden=YES; }
- (void)sincronizar{
 float vals[]={gSat,gCon,gBri,gExp,gVig,gGrao,gNit,gTempF,gCroma,gBloom,gGamma,gSplit,gFxaa,gMotion,gDof,gPretos};
 for(UISlider *sl in gSliders) sl.value=vals[sl.tag];
 if(gBotao) [gBotao setTitle:[NSString stringWithFormat:@"ReShade: %s (%ld)",
   nomePreset(),gFrames] forState:UIControlStateNormal];
}
- (void)abrir{
 if(gPainel){ gPainel.hidden=!gPainel.hidden; [self sincronizar]; return; }
 UIWindow *win=nil;
 for(UIWindowScene *s in UIApplication.sharedApplication.connectedScenes)
  for(UIWindow *w in s.windows) if(w.isKeyWindow) win=w;
 if(!win) return;
 CGFloat W=MIN(win.bounds.size.width-24,420);
 CGFloat H=MIN(620.0,win.bounds.size.height-84);
 UIView *p=[[UIView alloc]initWithFrame:CGRectMake(12,72,W,H)];
 p.autoresizingMask=UIViewAutoresizingFlexibleRightMargin|UIViewAutoresizingFlexibleBottomMargin;
 UIScrollView *scroll=[[UIScrollView alloc]initWithFrame:p.bounds];
 scroll.contentSize=CGSizeMake(W,1420); scroll.alwaysBounceVertical=YES; scroll.showsVerticalScrollIndicator=YES;
 [p addSubview:scroll];
 p.backgroundColor=[UIColor colorWithWhite:0.05 alpha:0.92]; p.layer.cornerRadius=16;
 p.layer.borderColor=UIColor.greenColor.CGColor; p.layer.borderWidth=1;
 UILabel *tit=[[UILabel alloc]initWithFrame:CGRectMake(14,8,W-60,28)];
 tit.text=@"H4YZ1N ReShade Painel"; tit.textColor=UIColor.greenColor;
 tit.font=[UIFont boldSystemFontOfSize:17]; [p addSubview:tit];
 UIButton *x=[UIButton buttonWithType:UIButtonTypeSystem];
 x.frame=CGRectMake(W-46,6,36,32); [x setTitle:@"X" forState:UIControlStateNormal];
 [x setTitleColor:UIColor.whiteColor forState:UIControlStateNormal];
 [x addTarget:self action:@selector(fechar) forControlEvents:UIControlEventTouchUpInside];
 [p addSubview:x];
 NSArray *presets=@[@"OFF",@"Cinema",@"NaturalVision",@"Vibrante",@"Neon",@"P&B"];
 for(int i=0;i<6;i++){ UIButton *b=[UIButton buttonWithType:UIButtonTypeSystem];
  b.frame=CGRectMake(12+(i%3)*((W-24)/3),42+(i/3)*38,(W-32)/3,32); b.tag=i;
  b.backgroundColor=[UIColor colorWithWhite:0.18 alpha:1]; b.layer.cornerRadius=8;
  [b setTitle:presets[i] forState:UIControlStateNormal];
  [b setTitleColor:UIColor.whiteColor forState:UIControlStateNormal];
  b.titleLabel.font=[UIFont systemFontOfSize:13];
  [b addTarget:self action:@selector(presetTocou:) forControlEvents:UIControlEventTouchUpInside];
  [scroll addSubview:b]; }
 NSArray *nomes=@[@"Saturacao",@"Contraste",@"Brilho",@"Exposicao",@"Vinheta",@"Grao",@"Nitidez",@"Temperatura",@"Aberracao cromatica",@"Bloom / brilho neon",@"Gamma / sombras",@"Comparar antes/depois",@"FXAA anti-serrilhado",@"Motion blur",@"Profundidade de campo",@"Pretos / sombras"];
 float mins[]={0,0.5,-0.3,-1,0,0,0,-1,0,0,0.5,0,0,0,0,-1}; float maxs[]={2,1.8,0.3,1,1.5,0.6,2,1,1,1,1.8,1,1,1,1,1};
 gSliders=[NSMutableArray array];
 for(int i=0;i<16;i++){ CGFloat y=126+i*46;
  UILabel *l=[[UILabel alloc]initWithFrame:CGRectMake(14,y,W-28,18)];
  l.text=nomes[i]; l.textColor=UIColor.whiteColor; l.font=[UIFont systemFontOfSize:13];
  [scroll addSubview:l];
  UISlider *sl=[[UISlider alloc]initWithFrame:CGRectMake(14,y+18,W-28,26)];
  sl.minimumValue=mins[i]; sl.maximumValue=maxs[i]; sl.tag=i;
  sl.minimumTrackTintColor=UIColor.greenColor;
  [sl addTarget:self action:@selector(sliderMudou:) forControlEvents:UIControlEventValueChanged];
  [scroll addSubview:sl]; [gSliders addObject:sl]; }
 UIButton *imp=[UIButton buttonWithType:UIButtonTypeSystem];
 imp.frame=CGRectMake(12,874,W-24,40); imp.backgroundColor=UIColor.greenColor; imp.layer.cornerRadius=10;
 [imp setTitle:@"Importar preset ReShade/ENB (.ini)" forState:UIControlStateNormal];
 [imp setTitleColor:UIColor.blackColor forState:UIControlStateNormal];
 imp.titleLabel.font=[UIFont boldSystemFontOfSize:14];
 [imp addTarget:self action:@selector(importarTocou) forControlEvents:UIControlEventTouchUpInside];
 [scroll addSubview:imp];
 NSArray *extras=@[@"Modo performance (metade dos frames)",@"FPS na tela: ligado/desligado",@"Resolucao dinamica auto",@"Temperatura auto dia/noite",@"Screenshot com efeito",@"Perfil 1 (toque carrega, segurar salva)",@"Perfil 2 (toque carrega, segurar salva)",@"Perfil 3 (toque carrega, segurar salva)",@"Exportar meu preset (.ini)",@"Resetar tudo"];
 SEL acoes[]={@selector(perfTocou:),@selector(fpsTocou:),@selector(dinamicaTocou:),@selector(autoTempTocou:),@selector(screenshotTocou),@selector(perfilTocou:),@selector(perfilTocou:),@selector(perfilTocou:),@selector(exportarTocou),@selector(resetTocou)};
 for(int i=0;i<10;i++){ UIButton *b=[UIButton buttonWithType:UIButtonTypeSystem];
  b.frame=CGRectMake(12,924+i*46,W-24,38); b.tag=i;
  b.backgroundColor=[UIColor colorWithWhite:0.18 alpha:1]; b.layer.cornerRadius=10;
  [b setTitle:extras[i] forState:UIControlStateNormal];
  [b setTitleColor:UIColor.whiteColor forState:UIControlStateNormal];
  b.titleLabel.font=[UIFont systemFontOfSize:14];
  [b addTarget:self action:acoes[i] forControlEvents:UIControlEventTouchUpInside];
  if(i>=5&&i<=7){ UILongPressGestureRecognizer *lp=[[UILongPressGestureRecognizer alloc]
    initWithTarget:self action:@selector(perfilSalvar:)]; [b addGestureRecognizer:lp]; }
  [scroll addSubview:b]; }
 [win addSubview:p]; gPainel=p; [self sincronizar];
}
@end
static void aplicarPreset(int i){ gPreset=i;
 if(i<6){ gSat=kPresets[i][0];gCon=kPresets[i][1];gVig=kPresets[i][2];gGrao=kPresets[i][3];
  gBri=0;gExp=0;gNit=0.5;gTempF=0;gCroma=0;gBloom=0;gGamma=1;gSplit=0;gFxaa=0;gMotion=0;gDof=0;gPretos=0; } salvar(); }
@interface RSBotao : UIButton @end
@implementation RSBotao
- (void)tocou{ [[RSPainel shared] abrir]; }
@end

__attribute__((constructor)) static void iniciar(void){
 carregar(); importarPreset();
 Method mn=class_getInstanceMethod([CAMetalLayer class],@selector(nextDrawable));
 if(mn){ oNext=(void*)method_getImplementation(mn); method_setImplementation(mn,(IMP)nNext); }
 unsigned int total=0; Class *classes=objc_copyClassList(&total);
 for(unsigned int i=0;i<total;i++){
  Class c=classes[i];
  unsigned int mc=0; Method *ms=class_copyMethodList(c,&mc);
  for(unsigned int j=0;j<mc;j++){
   SEL sel=method_getName(ms[j]);
   if(sel==@selector(presentDrawable:)){
     if(!o1) o1=(void*)method_getImplementation(ms[j]);
     method_setImplementation(ms[j],(IMP)n1); }
   if(sel==@selector(presentDrawable:atTime:)){
     if(!o2) o2=(void*)method_getImplementation(ms[j]);
     method_setImplementation(ms[j],(IMP)n2); }
   if(sel==@selector(presentDrawable:afterMinimumDuration:)){
     if(!o3) o3=(void*)method_getImplementation(ms[j]);
     method_setImplementation(ms[j],(IMP)n3); }
  }
  if(ms) free(ms);
 }
 if(classes) free(classes);
 dispatch_async(dispatch_get_main_queue(),^{
  UIWindow *win=nil;
  for(UIWindowScene *s in UIApplication.sharedApplication.connectedScenes)
   for(UIWindow *w in s.windows) if(w.isKeyWindow) win=w;
  if(!win) win=UIApplication.sharedApplication.windows.firstObject;
  if(win){ RSBotao *b=[RSBotao buttonWithType:UIButtonTypeSystem];
   b.frame=CGRectMake(12,60,250,36); b.backgroundColor=[UIColor colorWithWhite:0 alpha:0.55];
   b.layer.cornerRadius=10; [b setTitleColor:UIColor.greenColor forState:UIControlStateNormal];
   [b setTitle:@"ReShade: Painel" forState:UIControlStateNormal];
   [b addTarget:b action:@selector(tocou) forControlEvents:UIControlEventTouchUpInside];
   [win addSubview:b]; gBotao=b;
   UILabel *fl=[[UILabel alloc]initWithFrame:CGRectMake(win.bounds.size.width-110,60,98,30)];
   fl.textColor=UIColor.greenColor; fl.font=[UIFont boldSystemFontOfSize:16];
   fl.textAlignment=NSTextAlignmentRight; fl.text=@"-- FPS";
   fl.backgroundColor=[UIColor colorWithWhite:0 alpha:0.45]; fl.layer.cornerRadius=8;
   fl.clipsToBounds=YES; fl.hidden=!gMostrarFPS; fl.autoresizingMask=UIViewAutoresizingFlexibleLeftMargin;
   [win addSubview:fl]; gFPSLabel=fl;
   [NSTimer scheduledTimerWithTimeInterval:0.12 repeats:YES block:^(NSTimer *t){
     static BOOL apertado=NO;
     GCController *c=GCController.controllers.firstObject;
     BOOL lb=c.extendedGamepad.leftShoulder.isPressed;
     BOOL rb=c.extendedGamepad.rightShoulder.isPressed;
     if(lb&&rb&&!apertado){ apertado=YES; [[RSPainel shared] abrir]; }
     if(!lb||!rb) apertado=NO;
   }];
  }
 });
}
