using System;
using System.Collections.ObjectModel;
using System.Net.Http;
using System.Text.RegularExpressions;
using Windows.Data.Json;
using Windows.System;
using Windows.UI.Xaml;
using Windows.UI.Xaml.Controls;
using Windows.UI.Xaml.Input;

namespace HaySoundXbox {
 public class Musica {
  public string Id { get; set; }
  public string Title { get; set; }
  public string Author { get; set; }
  public string Duration { get; set; }
  public string Thumbnail { get; set; }
  public string Subtitle { get { return Author + " · " + Duration; } }
 }

 public sealed partial class MainPage : Page {
  private readonly ObservableCollection<Musica> musicas =
   new ObservableCollection<Musica>();
  private bool tocando = false;

  public MainPage() {
   InitializeComponent();
   Lista.ItemsSource = musicas;
   Carregar("https://search.mtamusicas.com/topbrasil");
  }

  private async void Carregar(string url) {
   try {
    using (var http = new HttpClient()) {
     http.DefaultRequestHeaders.Add("User-Agent", "Mozilla/5.0");
     var texto = await http.GetStringAsync(url);
     var lista = JsonArray.Parse(texto);
     musicas.Clear();
     foreach (var item in lista) {
      var o = item.GetObject();
      musicas.Add(new Musica {
       Id = Texto(o, "id"),
       Title = Texto(o, "title"),
       Author = Texto(o, "author"),
       Duration = Texto(o, "duration"),
       Thumbnail = "https://i.ytimg.com/vi/" + Texto(o, "id") + "/hqdefault.jpg"
      });
     }
     if (musicas.Count == 0) Tocando.Text = "Nada encontrado.";
    }
   } catch {
    Tocando.Text = "Sem conexão. Tenta buscar de novo.";
   }
  }

  private string Texto(JsonObject o, string chave) {
   return o.ContainsKey(chave) && o[chave].ValueType == JsonValueType.String
    ? o[chave].GetString() : "";
  }

  private void Buscar_Click(object sender, RoutedEventArgs e) { Buscar(); }

  private void Busca_KeyDown(object sender, KeyRoutedEventArgs e) {
   if (e.Key == VirtualKey.Enter) Buscar();
  }

  private void Buscar() {
   var q = Busca.Text.Trim();
   if (q.Length == 0) return;
   Tocando.Text = "Buscando...";
   Carregar("https://search.mtamusicas.com/api/v1/search-youtube?q=" +
    Uri.EscapeDataString(q));
  }

  private string Slug(string titulo) {
   var s = Regex.Replace(titulo, "[^A-Za-z0-9]+", "_").Trim('_');
   return s.Length == 0 ? "musica" : s;
  }

  private void Lista_ItemClick(object sender, ItemClickEventArgs e) {
   var m = e.ClickedItem as Musica;
   if (m == null) return;
   PlayerOculto.Navigate(new Uri(
    "https://play.mtamusicas.com/" + Slug(m.Title) + "/" + m.Id));
   tocando = true;
   BtnPlayPause.Content = "⏸";
   Tocando.Text = "Tocando: " + m.Title;
  }

  private async void PlayPause_Click(object sender, RoutedEventArgs e) {
   try {
    await PlayerOculto.InvokeScriptAsync("eval", new[] {
     "document.querySelectorAll('video,audio').forEach(function(m){" +
     "if(m.paused){m.play()}else{m.pause()}});" +
     "document.querySelectorAll('iframe').forEach(function(f){" +
     "try{f.contentWindow.postMessage(JSON.stringify({event:'command'," +
     "func:'" + (tocando ? "pauseVideo" : "playVideo") + "',args:[]}),'*')}catch(e){}});"
    });
    tocando = !tocando;
    BtnPlayPause.Content = tocando ? "⏸" : "▶";
   } catch { }
  }
 }
}
