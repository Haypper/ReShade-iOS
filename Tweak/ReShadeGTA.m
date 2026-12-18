// ReShadeGTA H4YZ1N - pos-processamento Metal injetado no GTA V Port iOS
// Hook em -[MTLCommandBuffer presentDrawable:] : antes de apresentar,
// roda um compute shader na textura do drawable (saturacao, contraste,
// vinheta, grao). Botao flutuante troca o preset.
#import <Foundation/Foundation.h>
#import <UIKit/UIKit.h>
#import <Metal/Metal.h>
#import <QuartzCore/CAMetalLayer.h>
#import <objc/runtime.h>

static float gSat=1.15f, gCon=1.08f, gVig=0.25f, gGrao=0.0f;
static int gPreset=2;
static const char *kNomes[]={"OFF","Cinema","NaturalVision","Vibrante/GTA","Cyberpunk Neon","Preto e Branco"};
static const float kPresets[][4]={
 {1.0,1.0,0.0,0.0},{0.9,1.25,0.8,0.25},{1.15,1.08,0.25,0.0},
 {1.55,1.2,0.35,0.05},{1.8,1.3,0.6,0.1},{0.0,1.35,0.7,0.3}};

static id<MTLComputePipelineState> gPipe=nil;
static NSString *kShader=@
"#include <metal_stdlib>\nusing namespace metal;\n"
"kernel void reshade(texture2d<float, access::read_write> tex [[texture(0)]],"
" constant float4 &p [[buffer(0)]], constant float &tempo [[buffer(1)]],"
" uint2 gid [[thread_position_in_grid]]){\n"
" if(gid.x>=tex.get_width()||gid.y>=tex.get_height()) return;\n"
" float4 c=tex.read(gid);\n"
" float luma=dot(c.rgb,float3(0.299,0.587,0.114));\n"
" c.rgb=mix(float3(luma),c.rgb,p.x);\n"
" c.rgb=(c.rgb-0.5)*p.y+0.5;\n"
" float2 uv=float2(gid)/float2(tex.get_width(),tex.get_height());\n"
" float d=distance(uv,float2(0.5));\n"
" c.rgb*=1.0-p.z*smoothstep(0.45,0.95,d);\n"
" float n=fract(sin(dot(float2(gid)+tempo,float2(12.9898,78.233)))*43758.5453);\n"
" c.rgb+=(n-0.5)*p.w;\n"
" tex.write(clamp(c,0.0,1.0),gid);}\n";

static BOOL preparar(id<MTLDevice> dev){
 if(gPipe) return YES;
 NSError *e=nil;
 id<MTLLibrary> lib=[dev newLibraryWithSource:kShader options:nil error:&e];
 if(!lib) return NO;
 id<MTLFunction> fn=[lib newFunctionWithName:@"reshade"];
 gPipe=[dev newComputePipelineStateWithFunction:fn error:&e];
 return gPipe!=nil;
}

static void (*orig_present)(id,SEL,id)=NULL;
static void novo_present(id self,SEL _cmd,id drawable){
 @autoreleasepool{
  if(gPreset!=0 && [drawable respondsToSelector:@selector(texture)]){
   id<MTLTexture> tex=[drawable texture];
   id<MTLCommandBuffer> cb=(id<MTLCommandBuffer>)self;
   if(tex && preparar(cb.device) && (tex.usage & MTLTextureUsageShaderWrite)){
    id<MTLComputeCommandEncoder> enc=[cb computeCommandEncoder];
    [enc setComputePipelineState:gPipe];
    [enc setTexture:tex atIndex:0];
    float p[4]={gSat,gCon,gVig,gGrao};
    float tempo=(float)[NSDate timeIntervalSinceReferenceDate];
    [enc setBytes:p length:sizeof(p) atIndex:0];
    [enc setBytes:&tempo length:sizeof(tempo) atIndex:1];
    MTLSize tg=MTLSizeMake(16,16,1);
    MTLSize grid=MTLSizeMake((tex.width+15)/16,(tex.height+15)/16,1);
    [enc dispatchThreadgroups:grid threadsPerThreadgroup:tg];
    [enc endEncoding];
   }
  }
 }
 orig_present(self,_cmd,drawable);
}

@interface RSBotao : UIButton @end
@implementation RSBotao
- (void)tocou{
 gPreset=(gPreset+1)%6;
 gSat=kPresets[gPreset][0]; gCon=kPresets[gPreset][1];
 gVig=kPresets[gPreset][2]; gGrao=kPresets[gPreset][3];
 [self setTitle:[NSString stringWithFormat:@"ReShade: %s",kNomes[gPreset]] forState:UIControlStateNormal];
}
@end

__attribute__((constructor)) static void iniciar(void){
 dispatch_async(dispatch_get_main_queue(),^{
  Class cls=objc_getClass("MTLCommandBuffer");
  // a classe concreta varia; swizzle no protocolo via classe do primeiro buffer nao e possivel aqui,
  // entao swizzla as classes conhecidas do Metal
  for(NSString *nome in @[@"MTLCommandBuffer",@"AGXG15FamilyCommandBuffer",@"AGXG14FamilyCommandBuffer",
                          @"AGXG13FamilyCommandBuffer",@"AGXG12FamilyCommandBuffer",@"IOGPUMetalCommandBuffer"]){
   Class c=objc_getClass([nome UTF8String]);
   if(!c) continue;
   Method m=class_getInstanceMethod(c,@selector(presentDrawable:));
   if(m && !orig_present){
    orig_present=(void*)method_getImplementation(m);
    method_setImplementation(m,(IMP)novo_present);
   }
  }
  (void)cls;
  UIWindow *win=nil;
  for(UIWindowScene *s in UIApplication.sharedApplication.connectedScenes)
   for(UIWindow *w in s.windows) if(w.isKeyWindow) win=w;
  if(!win) win=UIApplication.sharedApplication.windows.firstObject;
  if(win){
   RSBotao *b=[RSBotao buttonWithType:UIButtonTypeSystem];
   b.frame=CGRectMake(12,60,190,36);
   b.backgroundColor=[UIColor colorWithWhite:0 alpha:0.55];
   b.layer.cornerRadius=10;
   [b setTitleColor:UIColor.greenColor forState:UIControlStateNormal];
   [b setTitle:@"ReShade: NaturalVision" forState:UIControlStateNormal];
   [b addTarget:b action:@selector(tocou) forControlEvents:UIControlEventTouchUpInside];
   [win addSubview:b];
  }
 });
}
