import { WidgetAction, WidgetItem, WidgetSnapshot } from "@wox-launcher/wox-plugin"
import { sourceLabel } from "./game"
import { resultIcon } from "./results"
import { InstalledGame } from "./types"

export const FAVORITE_GAMES_WIDGET_ID = "favorite-games"
export const MAX_WIDGET_ITEMS = 12

export type GamesWidgetScope = "all" | "favorites"

export function normalizeWidgetScope(raw: string | undefined): GamesWidgetScope {
  return String(raw || "").trim() === "favorites" ? "favorites" : "all"
}

function widgetIconString(game: InstalledGame): string {
  if (!game.iconPath) return "relative:images/app.svg"
  const icon = resultIcon(game)
  return `${icon.ImageType}:${icon.ImageData}`
}

export function selectWidgetGames(games: InstalledGame[], favorites: string[], scope: GamesWidgetScope): InstalledGame[] {
  const byId = new Map(games.map(game => [game.id, game]))
  const selected: InstalledGame[] = []
  const seen = new Set<string>()

  for (const id of favorites) {
    const game = byId.get(id)
    if (game && !seen.has(game.id)) {
      selected.push(game)
      seen.add(game.id)
    }
  }

  if (scope === "all") {
    const rest = games.filter(game => !seen.has(game.id)).sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }))
    selected.push(...rest)
  }

  return selected.slice(0, MAX_WIDGET_ITEMS)
}

export function buildGamesWidgetSnapshot(instanceId: string, scope: GamesWidgetScope, games: InstalledGame[], favorites: string[], launchTemplate: string): WidgetSnapshot {
  const favoriteSet = new Set(favorites)
  const chosen = selectWidgetGames(games, favorites, scope)
  const items: WidgetItem[] = []
  const actions: WidgetAction[] = []

  for (const game of chosen) {
    const actionId = `launch/${game.id}`
    const item: WidgetItem = {
      Id: game.id,
      Title: game.name,
      Subtitle: sourceLabel(game.source),
      Icon: widgetIconString(game),
      ActionId: actionId
    }
    if (scope === "all" && favoriteSet.has(game.id)) {
      item.Accessories = [{ Text: "★" }]
    }
    items.push(item)
    actions.push({
      Id: actionId,
      Title: launchTemplate.replace(/\{title\}/g, game.name),
      ToolbarTitle: "i18n:action_launch",
      SearchAliases: [`Launch ${game.name}`]
    })
  }

  actions.push({
    Id: "rescan",
    Title: "i18n:action_rescan",
    ToolbarTitle: "i18n:action_rescan",
    SearchAliases: ["Rescan Games"]
  })

  return {
    InstanceId: instanceId,
    Items: items,
    Actions: actions,
    CardActionIds: ["rescan"],
    EmptyState:
      scope === "favorites"
        ? { Title: "i18n:widget_empty_favorites_title", Subtitle: "i18n:widget_empty_favorites_subtitle" }
        : { Title: "i18n:widget_empty_title", Subtitle: "i18n:widget_empty_subtitle" }
  }
}
