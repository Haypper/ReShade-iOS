using System;
using Windows.UI.Xaml;
using Windows.UI.Xaml.Controls;
namespace HaySoundXbox {
 public sealed partial class MainPage : Page {
  public MainPage() { InitializeComponent(); }
  private void Voltar_Click(object sender, RoutedEventArgs e) {
   if (Navegador.CanGoBack) Navegador.GoBack();
  }
  private void Recarregar_Click(object sender, RoutedEventArgs e) {
   Navegador.Refresh();
  }
 }
}
