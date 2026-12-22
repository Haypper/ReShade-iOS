using System;
using System.Collections.Generic;
using System.Collections.ObjectModel;
using System.IO;
using System.Linq;
using System.Net.Http;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using Windows.Data.Json;
using Windows.Storage;
using Windows.System;
using Windows.UI;
using Windows.UI.Popups;
using Windows.UI.Xaml;
using Windows.UI.Xaml.Controls;
using Windows.UI.Xaml.Input;
using Windows.UI.Xaml.Media;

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
  private readonly ApplicationDataContainer dados =
   ApplicationData.Current.LocalSettings;
  private readonly string[] cores =
   { "#F97316", "#EC4899", "#22C55E", "#3B82F6", "#A855F7", "#EAB308" };
  private bool tocando = false;
  private Musica selecionada = null;
  private DispatcherTimer timerSono = null;

  public MainPage() {
   InitializeComponent();
   Lista.ItemsSource = musicas;
   MontarPerfis();
   AtualizarFiltro();
   Carregar("https://search.mtamusicas.com/topbrasil");
  }

  // ---------- Perfis ----------
  private List<string> Perfis() {
   var bruto = dados.Values["perfis"] as string;
   if (string.IsNullOrEmpty(bruto)) return new List<string> { "Hayzin|0" };
   return bruto.Split(';').ToList();
  }

  private void SalvarPerfis(List<string> lista) {
   dados.Values["perfis"] = string.Join(";", lista);
  }

  private Brush CorBrush(int indice) {
   var hex = cores[indice % cores.Length].TrimStart('#');
   return new SolidColorBrush(Color.FromArgb(255,
    Convert.ToByte(hex.Substring(0, 2), 16),
    Convert.ToByte(hex.Substring(2, 2), 16),
    Convert.ToByte(hex.Substring(4, 2), 16)));
  }

  private void MontarPerfis() {
   Bolhas.Children.Clear();
   foreach (var p in Perfis()) {
    var partes = p.Split('|');
    var nome = partes[0];
    var cor = partes.Length > 1 ? int.Parse(partes[1]) : 0;
    var painel = new StackPanel { Margin = new Thickness(18, 0, 18, 0) };
    var bolha = new Button {
     Width = 150, Height = 150, CornerRadius = new CornerRadius(75),
     Background = CorBrush(cor), Foreground = new SolidColorBrush(Colors.White),
     FontSize = 64, FontWeight = Windows.UI.Text.FontWeights.Bold,
     Content = nome.Substring(0, 1).ToUpper(), Tag = p
    };
    bolha.Click += (s, e) => Entrar(nome, cor);
    painel.Children.Add(bolha);
    painel.Children.Add(new TextBlock {
     Text = nome, FontSize = 22, Foreground = new SolidColorBrush(Colors.White),
     HorizontalAlignment = HorizontalAlignment.Center, Margin = new Thickness(0, 12, 0, 0)
    });
    Bolhas.Children.Add(painel);
   }
   var painelNovo = new StackPanel { Margin = new Thickness(18, 0, 18, 0) };
   var mais = new Button {
    Width = 150, Height = 150, CornerRadius = new CornerRadius(75),
    FontSize = 64, Content = "+"
   };
   mais.Click += async (s, e) => await CriarPerfil();
   painelNovo.Children.Add(mais);
   painelNovo.Children.Add(new TextBlock {
    Text = "Adicionar usuário", FontSize = 22,
    Foreground = new SolidColorBrush(Colors.White),
    HorizontalAlignment = HorizontalAlignment.Center,
    Margin = new Thickness(0, 12, 0, 0)
   });
   Bolhas.Children.Add(painelNovo);
  }

  private async Task CriarPerfil() {
   var caixa = new TextBox { PlaceholderText = "Nome do perfil", FontSize = 20 };
   var dialogo = new ContentDialog {
    Title = "Novo perfil", Content = caixa,
    PrimaryButtonText = "Criar", CloseButtonText = "Cancelar"
   };
   var resultado = await dialogo.ShowAsync();
   var nome = caixa.Text.Trim().Replace(";", "").Replace("|", "");
   if (resultado != ContentDialogResult.Primary || nome.Length == 0) return;
   var lista = Perfis();
   var cor = lista.Count % cores.Length;
   lista.Add(nome + "|" + cor);
   SalvarPerfis(lista);
   MontarPerfis();
   Entrar(nome, cor);
  }

  private void Entrar(string nome, int cor) {
   TelaPerfis.Visibility = Visibility.Collapsed;
   Saudacao.Text = "  Olá, " + nome + " · © H4YZ1N";
   BtnPerfil.Content = nome.Substring(0, 1).ToUpper();
   BtnPerfil.Background = CorBrush(cor);
   BtnPerfil.Foreground = new SolidColorBrush(Colors.White);
  }

  private void TrocarPerfil_Click(object sender, RoutedEventArgs e) {
   MontarPerfis();
   TelaPerfis.Visibility = Visibility.Visible;
  }

  // ---------- Playlists ----------
  private Dictionary<string, List<Musica>> Playlists() {
   var mapa = new Dictionary<string, List<Musica>>();
   var bruto = dados.Values["playlists"] as string;
   if (string.IsNullOrEmpty(bruto)) return mapa;
   foreach (var linha in bruto.Split('\n')) {
    var partes = linha.Split('\t');
    if (partes.Length < 2) continue;
    var nome = partes[0];
    if (!mapa.ContainsKey(nome)) mapa[nome] = new List<Musica>();
    if (partes.Length >= 5) {
     mapa[nome].Add(new Musica {
      Id = partes[1], Title = partes[2], Author = partes[3], Duration = partes[4],
      Thumbnail = "https://i.ytimg.com/vi/" + partes[1] + "/hqdefault.jpg"
     });
    }
   }
   return mapa;
  }

  private void SalvarPlaylists(Dictionary<string, List<Musica>> mapa) {
   var linhas = new List<string>();
   foreach (var par in mapa) {
    if (par.Value.Count == 0) linhas.Add(par.Key + "\t");
    foreach (var m in par.Value) {
     linhas.Add(string.Join("\t", par.Key, m.Id, Limpar(m.Title),
      Limpar(m.Author), Limpar(m.Duration)));
    }
   }
   dados.Values["playlists"] = string.Join("\n", linhas);
  }

  private string Limpar(string s) {
   return (s ?? "").Replace("\t", " ").Replace("\n", " ");
  }

  private void AtualizarFiltro() {
   var atual = FiltroPlaylist.SelectedItem as string;
   FiltroPlaylist.Items.Clear();
   FiltroPlaylist.Items.Add("Tudo");
   foreach (var nome in Playlists().Keys) FiltroPlaylist.Items.Add(nome);
   FiltroPlaylist.SelectedItem =
    atual != null && FiltroPlaylist.Items.Contains(atual) ? atual : "Tudo";
  }

  private void Filtro_SelectionChanged(object sender, SelectionChangedEventArgs e) {
   var nome = FiltroPlaylist.SelectedItem as string;
   if (nome == null || nome == "Tudo") return;
   var mapa = Playlists();
   musicas.Clear();
   if (mapa.ContainsKey(nome))
    foreach (var m in mapa[nome]) musicas.Add(m);
   Tocando.Text = "Playlist: " + nome;
  }

  private async void NovaPlaylist_Click(object sender, RoutedEventArgs e) {
   var caixa = new TextBox { PlaceholderText = "Nome da playlist", FontSize = 20 };
   var dialogo = new ContentDialog {
    Title = "Nova playlist", Content = caixa,
    PrimaryButtonText = "Criar", CloseButtonText = "Cancelar"
   };
   var resultado = await dialogo.ShowAsync();
   var nome = caixa.Text.Trim().Replace("\t", "").Replace("\n", "");
   if (resultado != ContentDialogResult.Primary || nome.Length == 0) return;
   var mapa = Playlists();
   if (!mapa.ContainsKey(nome)) mapa[nome] = new List<Musica>();
   SalvarPlaylists(mapa);
   AtualizarFiltro();
   Tocando.Text = "Playlist criada: " + nome;
  }

  private async void AdicionarPlaylist_Click(object sender, RoutedEventArgs e) {
   if (selecionada == null) {
    Tocando.Text = "Toca numa música primeiro pra selecionar.";
    return;
   }
   var mapa = Playlists();
   if (mapa.Count == 0) {
    Tocando.Text = "Cria uma playlist primeiro no botão + Playlist.";
    return;
   }
   var lista = new ListView { ItemsSource = mapa.Keys.ToList(), FontSize = 20 };
   var dialogo = new ContentDialog {
    Title = "Adicionar a qual playlist?", Content = lista,
    PrimaryButtonText = "Adicionar", CloseButtonText = "Cancelar"
   };
   var resultado = await dialogo.ShowAsync();
   var nome = lista.SelectedItem as string;
   if (resultado != ContentDialogResult.Primary || nome == null) return;
   if (!mapa[nome].Any(m => m.Id == selecionada.Id))
    mapa[nome].Add(selecionada);
   SalvarPlaylists(mapa);
   Tocando.Text = "Adicionada em " + nome + ": " + selecionada.Title;
  }

  // ---------- Timer pra dormir ----------
  private void Timer_Click(object sender, RoutedEventArgs e) {
   var item = sender as MenuFlyoutItem;
   var minutos = item != null ? int.Parse(item.Tag.ToString()) : 0;
   if (timerSono != null) { timerSono.Stop(); timerSono = null; }
   if (minutos == 0) {
    BtnTimer.Content = "🌙 Timer";
    Tocando.Text = "Timer desligado.";
    return;
   }
   timerSono = new DispatcherTimer {
    Interval = TimeSpan.FromMinutes(minutos)
   };
   timerSono.Tick += async (s, ev) => {
    timerSono.Stop();
    await PausarTudo();
    BtnTimer.Content = "🌙 Timer";
    Tocando.Text = "Timer: pausado pra dormir. Boa noite!";
   };
   timerSono.Start();
   BtnTimer.Content = "🌙 " + minutos + " min";
   Tocando.Text = "Timer pra dormir: " + minutos + " minutos.";
  }

  // ---------- Download offline ----------
  private async void Baixar_Click(object sender, RoutedEventArgs e) {
   if (selecionada == null) {
    Tocando.Text = "Toca numa música primeiro pra selecionar.";
    return;
   }
   Tocando.Text = "Baixando: " + selecionada.Title;
   try {
    var urlAudio = await UrlAudioPiped(selecionada.Id);
    if (urlAudio == null) {
     Tocando.Text = "A fonte recusou o download dessa música. Tenta outra.";
     return;
    }
    using (var http = new HttpClient()) {
     var bytes = await http.GetByteArrayAsync(urlAudio);
     var arquivo = await ApplicationData.Current.LocalFolder.CreateFileAsync(
      selecionada.Id + ".m4a", CreationCollisionOption.ReplaceExisting);
     await FileIO.WriteBytesAsync(arquivo, bytes);
    }
    Tocando.Text = "Baixada pra ouvir offline: " + selecionada.Title;
   } catch {
    Tocando.Text = "Não consegui baixar essa música agora.";
   }
  }

  private async Task<string> UrlAudioPiped(string id) {
   string[] instancias = {
    "https://api.piped.private.coffee",
    "https://pipedapi.kavin.rocks",
    "https://pipedapi.adminforge.de"
   };
   using (var http = new HttpClient()) {
    http.Timeout = TimeSpan.FromSeconds(15);
    foreach (var baseUrl in instancias) {
     try {
      var texto = await http.GetStringAsync(baseUrl + "/streams/" + id);
      var o = JsonObject.Parse(texto);
      if (!o.ContainsKey("audioStreams")) continue;
      foreach (var item in o["audioStreams"].GetArray()) {
       var fluxo = item.GetObject();
       if (fluxo.ContainsKey("url"))
        return fluxo["url"].GetString();
      }
     } catch { }
    }
   }
   return null;
  }

  private async Task<StorageFile> ArquivoOffline(string id) {
   try {
    return await ApplicationData.Current.LocalFolder.GetFileAsync(id + ".m4a");
   } catch { return null; }
  }

  // ---------- Busca e player ----------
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
   FiltroPlaylist.SelectedItem = "Tudo";
   Tocando.Text = "Buscando...";
   Carregar("https://search.mtamusicas.com/api/v1/search-youtube?q=" +
    Uri.EscapeDataString(q));
  }

  private string Slug(string titulo) {
   var s = Regex.Replace(titulo, "[^A-Za-z0-9]+", "_").Trim('_');
   return s.Length == 0 ? "musica" : s;
  }

  private async void Lista_ItemClick(object sender, ItemClickEventArgs e) {
   var m = e.ClickedItem as Musica;
   if (m == null) return;
   selecionada = m;
   var offline = await ArquivoOffline(m.Id);
   if (offline != null) {
    PlayerLocal.SetSource(await offline.OpenAsync(FileAccessMode.Read),
     "audio/mp4");
    PlayerLocal.Play();
    tocando = true;
    BtnPlayPause.Content = "⏸";
    Tocando.Text = "Tocando offline: " + m.Title;
    return;
   }
   PlayerOculto.Navigate(new Uri(
    "https://play.mtamusicas.com/" + Slug(m.Title) + "/" + m.Id));
   tocando = true;
   BtnPlayPause.Content = "⏸";
   Tocando.Text = "Tocando: " + m.Title;
  }

  private async Task PausarTudo() {
   PlayerLocal.Pause();
   try {
    await PlayerOculto.InvokeScriptAsync("eval", new[] {
     "document.querySelectorAll('video,audio').forEach(function(m){m.pause()});" +
     "document.querySelectorAll('iframe').forEach(function(f){" +
     "try{f.contentWindow.postMessage(JSON.stringify({event:'command'," +
     "func:'pauseVideo',args:[]}),'*')}catch(e){}});"
    });
   } catch { }
   tocando = false;
   BtnPlayPause.Content = "▶";
  }

  private async void PlayPause_Click(object sender, RoutedEventArgs e) {
   if (tocando) { await PausarTudo(); return; }
   PlayerLocal.Play();
   try {
    await PlayerOculto.InvokeScriptAsync("eval", new[] {
     "document.querySelectorAll('video,audio').forEach(function(m){m.play()});" +
     "document.querySelectorAll('iframe').forEach(function(f){" +
     "try{f.contentWindow.postMessage(JSON.stringify({event:'command'," +
     "func:'playVideo',args:[]}),'*')}catch(e){}});"
    });
   } catch { }
   tocando = true;
   BtnPlayPause.Content = "⏸";
  }
 }
}
