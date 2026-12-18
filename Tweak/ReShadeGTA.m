// ReShadeGTA v2 H4YZ1N - hook Metal amplo
#import <Foundation/Foundation.h>
#import <UIKit/UIKit.h>
#import <Metal/Metal.h>
#import <QuartzCore/CAMetalLayer.h>
#import <objc/runtime.h>

static float gSat=1.55f,gCon=1.2f,gVig=0.35f,gGrao=0.05f;
static int gPreset=3; static long gFrames=0;
static const char *kNomes[]={"OFF","Cinema","NaturalVision","Vibrante/GTA","Cyberpunk Neon","Preto e Branco"};
static const float kPresets[][4]={{1,1,0,0},{0.9,1.25,0.8,0.25},{1.15,1.08,0.25,0},{1.55,1.2,0.35,0.05},{1.8,1.3,0.6,0.1},{0,1.35,0.7,0.3}};
static id<MTLComputePipelineState> gPipe=nil;
static UIButton *gBotao=nil;

static NSString *kShader=@
"#include <metal_stdlib>\nusing namespace metal;\n"
"kernel void reshade(texture2d<float, access::read_write> tex [[texture(0)]],"
" constant float4 &p [[buffer(0)]], constant float &tempo [[buffer(1)]],"
" uint2 gid [[thread_position_in_grid]]){\n"
" if(gid.x>=tex.get_width()||gid.y>=tex.get_height()) return;\n"
" float4 c=tex.read(gid); float luma=dot(c.rgb,float3(0.299,0.587,0.114));\n"
" c.rgb=mix(float3(luma),c.rgb,p.x); c.rgb=(c.rgb-0.5)*p.y+0.5;\n"
" float2 uv=float2(gid)/float2(tex.get_width(),tex.get_height());\n"
" c.rgb*=1.0-p.z*smoothstep(0.45,0.95,distance(uv,float2(0.5)));\n"
" float n=fract(sin(dot(float2(gid)+tempo,float2(12.9898,78.233)))*43758.5453);\n"
" c.rgb+=(n-0.5)*p.w; tex.write(clamp(c,0.0,1.0),gid);}\n";

static BOOL preparar(id<MTLDevice> dev){
 if(gPipe) return YES; NSError *e=nil;
 id<MTLLibrary> lib=[dev newLibraryWithSource:kShader options:nil error:&e];
 if(!lib) return NO;
 gPipe=[dev newComputePipelineStateWithFunction:[lib newFunctionWithName:@"reshade"] error:&e];
 return gPipe!=nil;
}
static void processar(id cb_, id drawable){
 if(gPreset==0||!drawable) return;
 @autoreleasepool{
  id<MTLTexture> tex=nil;
  if([drawable respondsToSelector:@selector(texture)]) tex=[drawable texture];
  id<MTLCommandBuffer> cb=(id<MTLCommandBuffer>)cb_;
  if(!tex||!preparar(cb.device)) return;
  id<MTLComputeCommandEncoder> enc=[cb computeCommandEncoder];
  [enc setComputePipelineState:gPipe]; [enc setTexture:tex atIndex:0];
  float p[4]={gSat,gCon,gVig,gGrao};
  float tempo=(float)[NSDate timeIntervalSinceReferenceDate];
  [enc setBytes:p length:sizeof(p) atIndex:0];
  [enc setBytes:&tempo length:sizeof(tempo) atIndex:1];
  [enc dispatchThreadgroups:MTLSizeMake((tex.width+15)/16,(tex.height+15)/16,1)
        threadsPerThreadgroup:MTLSizeMake(16,16,1)];
  [enc endEncoding]; gFrames++;
  if(gFrames%120==0 && gBotao) dispatch_async(dispatch_get_main_queue(),^{
   [gBotao setTitle:[NSString stringWithFormat:@"ReShade: %s (%ld)",kNomes[gPreset],gFrames]
           forState:UIControlStateNormal];});
 }
}
static void (*o1)(id,SEL,id)=NULL;
static void n1(id s,SEL c,id d){ processar(s,d); o1(s,c,d); }
static void (*o2)(id,SEL,id,double)=NULL;
static void n2(id s,SEL c,id d,double t){ processar(s,d); o2(s,c,d,t); }
static id (*oNext)(id,SEL)=NULL;
static id nNext(id s,SEL c){
 CAMetalLayer *l=(CAMetalLayer*)s;
 if(l.framebufferOnly) l.framebufferOnly=NO;
 return oNext(s,c);
}
@interface RSBotao : UIButton @end
@implementation RSBotao
- (void)tocou{ gPreset=(gPreset+1)%6;
 gSat=kPresets[gPreset][0];gCon=kPresets[gPreset][1];gVig=kPresets[gPreset][2];gGrao=kPresets[gPreset][3];
 [self setTitle:[NSString stringWithFormat:@"ReShade: %s (%ld)",kNomes[gPreset],gFrames] forState:UIControlStateNormal]; }
@end

__attribute__((constructor)) static void iniciar(void){
 // forca framebufferOnly=NO em toda CAMetalLayer
 Method mn=class_getInstanceMethod([CAMetalLayer class],@selector(nextDrawable));
 if(mn){ oNext=(void*)method_getImplementation(mn); method_setImplementation(mn,(IMP)nNext); }
 // swizzle presentDrawable em TODAS as classes que implementam
 unsigned int total=0; Class *classes=objc_copyClassList(&total);
 for(unsigned int i=0;i<total;i++){
  Class c=classes[i];
  unsigned int mc=0; Method *ms=class_copyMethodList(c,&mc);
  for(unsigned int j=0;j<mc;j++){
   SEL sel=method_getName(ms[j]);
   if(sel==@selector(presentDrawable:) && !o1){
     // guarda original da primeira; aplica em todas (implementacao Metal e compartilhada)
     o1=(void*)method_getImplementation(ms[j]); }
   if(sel==@selector(presentDrawable:)) method_setImplementation(ms[j],(IMP)n1);
   if(sel==@selector(presentDrawable:atTime:)){
     if(!o2) o2=(void*)method_getImplementation(ms[j]);
     method_setImplementation(ms[j],(IMP)n2); }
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
   b.frame=CGRectMake(12,60,230,36); b.backgroundColor=[UIColor colorWithWhite:0 alpha:0.55];
   b.layer.cornerRadius=10; [b setTitleColor:UIColor.greenColor forState:UIControlStateNormal];
   [b setTitle:@"ReShade: Vibrante/GTA (0)" forState:UIControlStateNormal];
   [b addTarget:b action:@selector(tocou) forControlEvents:UIControlEventTouchUpInside];
   [win addSubview:b]; gBotao=b; }
 });
}
