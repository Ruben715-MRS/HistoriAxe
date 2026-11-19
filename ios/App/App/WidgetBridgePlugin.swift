import Foundation
import Capacitor
import WebKit
import WidgetKit

// Le pont entre l'app (JavaScript) et ses widgets (enregistré dans MainViewController.capacitorDidLoad, sans paquet npm) :
//  - setData : js/widgetData.js prépare l'état de la série et du Défi du jour ; le plugin les dépose dans l'espace
//    partagé de l'app et de ses widgets (App Group), puis demande à iOS de redessiner les widgets ; setImage y copie l'image du portrait ;
//  - takeRoute : l'écran demandé par le dernier widget touché. Le lien historiaxe://widget/<écran> est reçu par SceneDelegate
//    (AppDelegate.swift, receive), gardé ici, et la page est prévenue par l'événement « axewidgetroute ». Ce chemin ne dépend pas du
//    plugin App : le lien n'est jamais perdu, que l'app soit lancée à froid ou déjà ouverte.
@objc(WidgetBridgePlugin)
public class WidgetBridgePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "WidgetBridgePlugin"
    public let jsName = "WidgetBridge"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "setData", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setImage", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "takeRoute", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "diagnostic", returnType: CAPPluginReturnPromise)
    ]

    // À garder identiques à HistoriAxeWidgets/StreakWidget.swift (StreakShared).
    static let appGroup = "group.com.historiaxe.app"
    static let dataFile = "widget-data.json"
    static let scheme = "historiaxe"

    // L'écran du dernier lien de widget, en attente que la page le reprenne (lu et écrit sur le fil principal).
    private static var pendingRoute: String?
    // Le dernier lien de widget reçu, pour le diagnostic des Réglages (js/widgetLinks.js).
    private static var lastReceived: (route: String, at: Date)?

    // Pour chaque lien reçu par l'app : garde l'écran d'un lien de widget et prévient la page. Vrai si c'en était un.
    @discardableResult
    static func receive(_ url: URL, webView: WKWebView?) -> Bool {
        guard url.scheme == scheme, url.host == "widget" else { return false }
        // « historiaxe://widget/citation/cit_x » → « citation/cit_x »
        let parts = url.pathComponents.filter { $0 != "/" }
        let route = parts.isEmpty ? "today" : parts.joined(separator: "/")
        pendingRoute = route
        lastReceived = (route, Date())
        webView?.evaluateJavaScript("window.dispatchEvent(new Event('axewidgetroute'))", completionHandler: nil)
        return true
    }

    @objc func setData(_ call: CAPPluginCall) {
        guard let json = call.getString("json"), let data = json.data(using: .utf8) else {
            call.reject("Données du widget absentes")
            return
        }
        guard let dir = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: Self.appGroup) else {
            call.reject("App Group indisponible (vérifier la capacité App Groups de la cible App)")
            return
        }
        do {
            try data.write(to: dir.appendingPathComponent(Self.dataFile), options: .atomic)
            WidgetCenter.shared.reloadAllTimelines()
            call.resolve()
        } catch {
            call.reject("Écriture des données du widget impossible", nil, error)
        }
    }

    // Pour le diagnostic des Réglages : l'espace partagé est-il accessible, et quel est le dernier lien de widget reçu par l'app native.
    @objc func diagnostic(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            var out: [String: Any] = [
                "appGroup": FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: Self.appGroup) != nil
            ]
            if let last = Self.lastReceived {
                out["lastRoute"] = last.route
                out["lastRouteAt"] = last.at.timeIntervalSince1970 * 1000
            }
            call.resolve(out)
        }
    }

    // Copie une image de l'app (« assets/portraits/x.jpg », dans le dossier public du paquet) vers l'espace partagé, sous le nom donné :
    // le widget ne peut pas lire les fichiers de l'app. Seuls les chemins d'assets/ et les noms simples sont acceptés.
    @objc func setImage(_ call: CAPPluginCall) {
        guard let path = call.getString("path"), let name = call.getString("name"),
              path.hasPrefix("assets/"), !path.contains(".."), !name.contains("/"), !name.contains("..") else {
            call.reject("Image du widget invalide")
            return
        }
        guard let dir = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: Self.appGroup) else {
            call.reject("App Group indisponible")
            return
        }
        let source = Bundle.main.bundleURL.appendingPathComponent("public").appendingPathComponent(path)
        do {
            let data = try Data(contentsOf: source)
            try data.write(to: dir.appendingPathComponent(name), options: .atomic)
            WidgetCenter.shared.reloadAllTimelines()
            call.resolve()
        } catch {
            call.reject("Copie de l'image du widget impossible", nil, error)
        }
    }

    @objc func takeRoute(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let route = Self.pendingRoute
            Self.pendingRoute = nil
            if let route {
                call.resolve(["route": route])
            } else {
                call.resolve()
            }
        }
    }
}
