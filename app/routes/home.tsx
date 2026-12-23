import * as React from "react"
import { useState, useEffect, useRef } from "react"
import { useLocation, useSearchParams } from "react-router"
import { rememberAppPlace } from "@/lib/app-place"
import { ShellBridge } from "@/components/ds/shell-bridge"
import { cn } from "@/lib/utils"
import { useSidebarAutoCollapsed, useFooterNav, WindowWidthContext } from "@/lib/use-media-query"
import { useKeyboardInset } from "@/lib/use-keyboard-inset"
import { KeyboardProbe } from "@/components/app/keyboard-probe"
import { FooterNav } from "@/components/app/footer-nav"
import { MobileAppHeader } from "@/components/app/mobile-app-header"
import { MediaListItem } from "@/components/ui/media-list-item"
import { SearchResultsView } from "@/components/app/search-results-view"
import { useMediaNav, slugify } from "@/lib/media-nav"
import { registerAlbums } from "@/lib/album-catalog"
import { CreditsProvider } from "@/components/app/credits-dialog"
import { AddToPlaylistProvider } from "@/components/app/add-to-playlist-dialog"
import { CreatePlaylistProvider } from "@/components/app/create-playlist-dialog"
import { FilesPurchaseProvider } from "@/components/app/files-purchase-provider"
import { MenuOptionsView } from "@/components/app/menu-options-view"
import { OfflineModelView } from "@/components/app/offline-model-view"
import { PlaylistEditDrawer, PlaylistEditorProvider } from "@/components/app/playlist-edit-drawer"
import { registerPlaylists } from "@/lib/playlist-catalog"
import { LogoCarousel } from "@/components/app/logo-carousel"
import { Sidebar } from "@/components/app/sidebar"
import { StudioMusicView } from "@/components/app/studio-music"
import { WalletView } from "@/components/app/wallet-view"
import { TransferView } from "@/components/app/transfer-view"
import { ManageView } from "@/components/app/manage-view"
import { ManageV2 } from "@/components/app/manage-v2"
import { ReportView } from "@/components/app/report-view"
import { Topbar, TopbarDefaultActions } from "@/components/app/topbar"
import { PurchasesView } from "@/components/app/purchases-view"
import { SettingsView } from "@/components/app/settings-view"
import { UserAvatar } from "@/components/ui/user-avatar"
import { PurchasedBadge } from "@/components/ui/purchased-badge"
import { ChipInput } from "@/components/ui/chip-input"
import { AVATAR_PALETTE } from "@/lib/avatar"
import { CartProvider } from "@/lib/cart"
import { UserLibraryProvider, useUserLibrary } from "@/lib/user-library"
import { UserAccountProvider } from "@/lib/user-account"
import { albumMetaFor, libraryIdForTitle } from "@/lib/album-meta"
import { AddMusicIcon } from "@/components/ui/media-icons"
import { componentDoc } from "@/lib/component-docs"
import { Markdown, MarkdownInline } from "@/components/ds/markdown"
import { Example, WINDOW_WIDTHS, PHONE_WIDTHS, DESKTOP_WIDTHS } from "@/components/ds/example"
import { FOOTER_NAV_BELOW, PRESENTATION_FROM } from "@/lib/use-media-query"
import { ResponsiveLab } from "@/components/ds/responsive-lab"
import { DocsButton } from "@/components/ds/docs-dialog"
import { TokenEditor } from "@/components/ds/token-editor"
import { RampController } from "@/components/ds/ramp-controller"
import DialogFormExample from "@/ds-examples/dialog-form"
import dialogFormSrc from "@/ds-examples/dialog-form.tsx?raw"
import CardRailRowExample from "@/ds-examples/card-rail-row"
import cardRailRowSrc from "@/ds-examples/card-rail-row.tsx?raw"
import CardRailGridExample from "@/ds-examples/card-rail-grid"
import cardRailGridSrc from "@/ds-examples/card-rail-grid.tsx?raw"
import SelectBasicExample from "@/ds-examples/select-basic"
import selectBasicExampleSrc from "@/ds-examples/select-basic.tsx?raw"
import AlbumCardBasicExample from "@/ds-examples/album-card-basic"
import albumCardBasicExampleSrc from "@/ds-examples/album-card-basic.tsx?raw"
import SongListItemBasicExample from "@/ds-examples/song-list-item-basic"
import songListItemBasicExampleSrc from "@/ds-examples/song-list-item-basic.tsx?raw"
import DetailMenuBasicExample from "@/ds-examples/detail-menu-basic"
import detailMenuBasicExampleSrc from "@/ds-examples/detail-menu-basic.tsx?raw"
import SkeletonBasicExample from "@/ds-examples/skeleton-basic"
import skeletonBasicExampleSrc from "@/ds-examples/skeleton-basic.tsx?raw"
import PopoverBasicExample from "@/ds-examples/popover-basic"
import popoverBasicExampleSrc from "@/ds-examples/popover-basic.tsx?raw"
import TableBasicExample from "@/ds-examples/table-basic"
import tableBasicExampleSrc from "@/ds-examples/table-basic.tsx?raw"
import ListTableBasicExample from "@/ds-examples/list-table-basic"
import listTableBasicExampleSrc from "@/ds-examples/list-table-basic.tsx?raw"
import BulkActionBarBasicExample from "@/ds-examples/bulk-action-bar-basic"
import bulkActionBarBasicExampleSrc from "@/ds-examples/bulk-action-bar-basic.tsx?raw"
import BulkActionBarCountsExample from "@/ds-examples/bulk-action-bar-counts"
import bulkActionBarCountsExampleSrc from "@/ds-examples/bulk-action-bar-counts.tsx?raw"
import PaginationBasicExample from "@/ds-examples/pagination-basic"
import paginationBasicExampleSrc from "@/ds-examples/pagination-basic.tsx?raw"
import CommandBasicExample from "@/ds-examples/command-basic"
import commandBasicExampleSrc from "@/ds-examples/command-basic.tsx?raw"
import CommandDialogExample from "@/ds-examples/command-dialog"
import commandDialogExampleSrc from "@/ds-examples/command-dialog.tsx?raw"
import OtpInputBasicExample from "@/ds-examples/otp-input-basic"
import otpInputBasicExampleSrc from "@/ds-examples/otp-input-basic.tsx?raw"
import FormBasicExample from "@/ds-examples/form-basic"
import formBasicExampleSrc from "@/ds-examples/form-basic.tsx?raw"
import MenuBasicExample from "@/ds-examples/menu-basic"
import menuBasicExampleSrc from "@/ds-examples/menu-basic.tsx?raw"
import NavRowBasicExample from "@/ds-examples/nav-row-basic"
import navRowBasicExampleSrc from "@/ds-examples/nav-row-basic.tsx?raw"
import NavigationMenuBasicExample from "@/ds-examples/navigationmenu-basic"
import navigationMenuBasicExampleSrc from "@/ds-examples/navigationmenu-basic.tsx?raw"
import DatePickerBasicExample from "@/ds-examples/datepicker-basic"
import datePickerBasicExampleSrc from "@/ds-examples/datepicker-basic.tsx?raw"
import CheckboxBasicExample from "@/ds-examples/checkbox-basic"
import checkboxBasicExampleSrc from "@/ds-examples/checkbox-basic.tsx?raw"
import SelectTrackBasicExample from "@/ds-examples/select-track-basic"
import selectTrackBasicExampleSrc from "@/ds-examples/select-track-basic.tsx?raw"
import RadioCardBasicExample from "@/ds-examples/radio-card-basic"
import radioCardBasicExampleSrc from "@/ds-examples/radio-card-basic.tsx?raw"
import SwitchBasicExample from "@/ds-examples/switch-basic"
import switchBasicExampleSrc from "@/ds-examples/switch-basic.tsx?raw"
import SliderBasicExample from "@/ds-examples/slider-basic"
import sliderBasicExampleSrc from "@/ds-examples/slider-basic.tsx?raw"
import ProgressBasicExample from "@/ds-examples/progress-basic"
import progressBasicExampleSrc from "@/ds-examples/progress-basic.tsx?raw"
import MeterBasicExample from "@/ds-examples/meter-basic"
import meterBasicExampleSrc from "@/ds-examples/meter-basic.tsx?raw"
import SpinnerBasicExample from "@/ds-examples/spinner-basic"
import spinnerBasicExampleSrc from "@/ds-examples/spinner-basic.tsx?raw"
import { OfflineBanner } from "@/components/ui/offline-banner"
import TopProgressBarBasicExample from "@/ds-examples/top-progress-bar-basic"
import topProgressBarBasicExampleSrc from "@/ds-examples/top-progress-bar-basic.tsx?raw"
import SplitButtonBasicExample from "@/ds-examples/split-button-basic"
import splitButtonBasicExampleSrc from "@/ds-examples/split-button-basic.tsx?raw"
import OfflineBannerBasicExample from "@/ds-examples/offline-banner-basic"
import offlineBannerBasicExampleSrc from "@/ds-examples/offline-banner-basic.tsx?raw"
import SeparatorBasicExample from "@/ds-examples/separator-basic"
import separatorBasicExampleSrc from "@/ds-examples/separator-basic.tsx?raw"
import AvatarBasicExample from "@/ds-examples/avatar-basic"
import avatarBasicExampleSrc from "@/ds-examples/avatar-basic.tsx?raw"
import UserAvatarBasicExample from "@/ds-examples/user-avatar-basic"
import userAvatarBasicExampleSrc from "@/ds-examples/user-avatar-basic.tsx?raw"
import UserAvatarPaletteExample from "@/ds-examples/user-avatar-palette"
import userAvatarPaletteExampleSrc from "@/ds-examples/user-avatar-palette.tsx?raw"
import TabsBasicExample from "@/ds-examples/tabs-basic"
import tabsBasicExampleSrc from "@/ds-examples/tabs-basic.tsx?raw"
import TabsSizesExample from "@/ds-examples/tabs-sizes"
import tabsSizesExampleSrc from "@/ds-examples/tabs-sizes.tsx?raw"
import TooltipBasicExample from "@/ds-examples/tooltip-basic"
import tooltipBasicExampleSrc from "@/ds-examples/tooltip-basic.tsx?raw"
import CollapsibleBasicExample from "@/ds-examples/collapsible-basic"
import collapsibleBasicExampleSrc from "@/ds-examples/collapsible-basic.tsx?raw"
import AccordionBasicExample from "@/ds-examples/accordion-basic"
import accordionBasicExampleSrc from "@/ds-examples/accordion-basic.tsx?raw"
import InputBasicExample from "@/ds-examples/input-basic"
import inputBasicExampleSrc from "@/ds-examples/input-basic.tsx?raw"
import FileFieldBasicExample from "@/ds-examples/file-field-basic"
import fileFieldBasicExampleSrc from "@/ds-examples/file-field-basic.tsx?raw"
import SortHeaderBasicExample from "@/ds-examples/sort-header-basic"
import sortHeaderBasicExampleSrc from "@/ds-examples/sort-header-basic.tsx?raw"
import ControlSizeLadderExample from "@/ds-examples/control-size-ladder"
import controlSizeLadderExampleSrc from "@/ds-examples/control-size-ladder.tsx?raw"
import GalleryDotsBasicExample from "@/ds-examples/gallery-dots-basic"
import galleryDotsBasicExampleSrc from "@/ds-examples/gallery-dots-basic.tsx?raw"
import StepperBasicExample from "@/ds-examples/stepper-basic"
import stepperBasicExampleSrc from "@/ds-examples/stepper-basic.tsx?raw"
import InputComposedExample from "@/ds-examples/input-composed"
import inputComposedExampleSrc from "@/ds-examples/input-composed.tsx?raw"
import ChipInputBasicExample from "@/ds-examples/chip-input-basic"
import chipInputBasicExampleSrc from "@/ds-examples/chip-input-basic.tsx?raw"
import NumberFieldBasicExample from "@/ds-examples/numberfield-basic"
import numberFieldBasicExampleSrc from "@/ds-examples/numberfield-basic.tsx?raw"
import MultiSelectBasicExample from "@/ds-examples/multi-select-basic"
import multiSelectBasicExampleSrc from "@/ds-examples/multi-select-basic.tsx?raw"
import SingleSelectBasicExample from "@/ds-examples/single-select-basic"
import singleSelectBasicExampleSrc from "@/ds-examples/single-select-basic.tsx?raw"
import ComboboxBasicExample from "@/ds-examples/combobox-basic"
import comboboxBasicExampleSrc from "@/ds-examples/combobox-basic.tsx?raw"
import AlertsBasicExample from "@/ds-examples/alerts-basic"
import alertsBasicExampleSrc from "@/ds-examples/alerts-basic.tsx?raw"
import AlertDialogBasicExample from "@/ds-examples/alertdialog-basic"
import alertDialogBasicExampleSrc from "@/ds-examples/alertdialog-basic.tsx?raw"
import DialogBasicExample from "@/ds-examples/dialog-basic"
import dialogBasicExampleSrc from "@/ds-examples/dialog-basic.tsx?raw"
import PurchaseAlbumDialogBasicExample from "@/ds-examples/purchase-album-dialog-basic"
import purchaseAlbumDialogBasicExampleSrc from "@/ds-examples/purchase-album-dialog-basic.tsx?raw"
import PurchaseAlbumDialogLiveExample from "@/ds-examples/purchase-album-dialog-live"
import purchaseAlbumDialogLiveExampleSrc from "@/ds-examples/purchase-album-dialog-live.tsx?raw"
import PaywallBasicExample from "@/ds-examples/paywall-basic"
import paywallBasicExampleSrc from "@/ds-examples/paywall-basic.tsx?raw"
import PaywallCheckoutExample from "@/ds-examples/paywall-checkout"
import PaywallCheckoutFreeExample from "@/ds-examples/paywall-checkout-free"
import paywallCheckoutExampleSrc from "@/ds-examples/paywall-checkout.tsx?raw"
import paywallCheckoutFreeExampleSrc from "@/ds-examples/paywall-checkout-free.tsx?raw"
import PaywallLiveExample from "@/ds-examples/paywall-live"
import paywallLiveExampleSrc from "@/ds-examples/paywall-live.tsx?raw"
import LoginBasicExample from "@/ds-examples/login-basic"
import loginBasicExampleSrc from "@/ds-examples/login-basic.tsx?raw"
import LoginLiveExample from "@/ds-examples/login-live"
import loginLiveExampleSrc from "@/ds-examples/login-live.tsx?raw"
import CreditsDialogBasicExample from "@/ds-examples/credits-dialog-basic"
import creditsDialogBasicExampleSrc from "@/ds-examples/credits-dialog-basic.tsx?raw"
import CreditsDialogLiveExample from "@/ds-examples/credits-dialog-live"
import creditsDialogLiveExampleSrc from "@/ds-examples/credits-dialog-live.tsx?raw"
import CreditsDialogASongExample from "@/ds-examples/credits-dialog-a-song"
import creditsDialogASongExampleSrc from "@/ds-examples/credits-dialog-a-song.tsx?raw"
import CreditsDialogBExample from "@/ds-examples/credits-dialog-b"
import CreditsDialogBSongExample from "@/ds-examples/credits-dialog-b-song"
import creditsDialogBSongExampleSrc from "@/ds-examples/credits-dialog-b-song.tsx?raw"
import creditsDialogBExampleSrc from "@/ds-examples/credits-dialog-b.tsx?raw"
import DrawerBasicExample from "@/ds-examples/drawer-basic"
import drawerBasicExampleSrc from "@/ds-examples/drawer-basic.tsx?raw"
import { ToastPreview } from "@/components/ui/toast"
import ToastBasicExample from "@/ds-examples/toast-basic"
import toastBasicExampleSrc from "@/ds-examples/toast-basic.tsx?raw"
import ToastLiveExample from "@/ds-examples/toast-live"
import toastLiveExampleSrc from "@/ds-examples/toast-live.tsx?raw"
import ButtonBasicExample from "@/ds-examples/button-basic"
import ButtonCatalogueExample from "@/ds-examples/button-catalogue"
import buttonCatalogueExampleSrc from "@/ds-examples/button-catalogue.tsx?raw"
import buttonBasicExampleSrc from "@/ds-examples/button-basic.tsx?raw"
import ToggleBasicExample from "@/ds-examples/toggle-basic"
import toggleBasicExampleSrc from "@/ds-examples/toggle-basic.tsx?raw"
import ToggleGroupBasicExample from "@/ds-examples/togglegroup-basic"
import toggleGroupBasicExampleSrc from "@/ds-examples/togglegroup-basic.tsx?raw"
import ToggleGroupSizesExample from "@/ds-examples/togglegroup-sizes"
import toggleGroupSizesExampleSrc from "@/ds-examples/togglegroup-sizes.tsx?raw"
import ToolbarBasicExample from "@/ds-examples/toolbar-basic"
import toolbarBasicExampleSrc from "@/ds-examples/toolbar-basic.tsx?raw"
import BadgeBasicExample from "@/ds-examples/badge-basic"
import badgeBasicExampleSrc from "@/ds-examples/badge-basic.tsx?raw"
import StatusBadgeBasicExample from "@/ds-examples/status-badge-basic"
import statusBadgeBasicExampleSrc from "@/ds-examples/status-badge-basic.tsx?raw"
import OrderStatusBadgeBasicExample from "@/ds-examples/order-status-badge-basic"
import orderStatusBadgeBasicExampleSrc from "@/ds-examples/order-status-badge-basic.tsx?raw"
import PurchasedBadgeBasicExample from "@/ds-examples/purchased-badge-basic"
import purchasedBadgeBasicExampleSrc from "@/ds-examples/purchased-badge-basic.tsx?raw"
import ChipsBasicExample from "@/ds-examples/chips-basic"
import chipsBasicExampleSrc from "@/ds-examples/chips-basic.tsx?raw"
import ChipsCountExample from "@/ds-examples/chips-count"
import chipsCountExampleSrc from "@/ds-examples/chips-count.tsx?raw"
import AlbumCardVariantsExample from "@/ds-examples/album-card-variants"
import albumCardVariantsExampleSrc from "@/ds-examples/album-card-variants.tsx?raw"
import ArtistCardBasicExample from "@/ds-examples/artist-card-basic"
import artistCardBasicExampleSrc from "@/ds-examples/artist-card-basic.tsx?raw"
import PlaylistCardBasicExample from "@/ds-examples/playlist-card-basic"
import playlistCardBasicExampleSrc from "@/ds-examples/playlist-card-basic.tsx?raw"
import CoverPlayButtonBasicExample from "@/ds-examples/cover-play-button-basic"
import coverPlayButtonBasicExampleSrc from "@/ds-examples/cover-play-button-basic.tsx?raw"
import CoverPlayButtonWaveExample from "@/ds-examples/cover-play-button-wave"
import coverPlayButtonWaveExampleSrc from "@/ds-examples/cover-play-button-wave.tsx?raw"
import SongListItemTrackNumberExample from "@/ds-examples/song-list-item-track-number"
import songListItemTrackNumberExampleSrc from "@/ds-examples/song-list-item-track-number.tsx?raw"
import MediaListItemBasicExample from "@/ds-examples/media-list-item-basic"
import mediaListItemBasicExampleSrc from "@/ds-examples/media-list-item-basic.tsx?raw"
import SearchBasicExample from "@/ds-examples/search-basic"
import searchBasicExampleSrc from "@/ds-examples/search-basic.tsx?raw"
import SearchPanelExample from "@/ds-examples/search-panel"
import searchPanelExampleSrc from "@/ds-examples/search-panel.tsx?raw"
import SongRailBasicExample from "@/ds-examples/song-rail-basic"
import songRailBasicExampleSrc from "@/ds-examples/song-rail-basic.tsx?raw"
import ReleaseShopBasicExample from "@/ds-examples/release-shop-basic"
import releaseShopBasicExampleSrc from "@/ds-examples/release-shop-basic.tsx?raw"
import ReleaseShopManyExample from "@/ds-examples/release-shop-many"
import releaseShopManyExampleSrc from "@/ds-examples/release-shop-many.tsx?raw"
import ReleaseCardBasicExample from "@/ds-examples/release-card-basic"
import releaseCardBasicExampleSrc from "@/ds-examples/release-card-basic.tsx?raw"
import ProductCardBasicExample from "@/ds-examples/product-card-basic"
import ProductCardRowExample from "@/ds-examples/product-card-row"
import productCardBasicExampleSrc from "@/ds-examples/product-card-basic.tsx?raw"
import productCardRowExampleSrc from "@/ds-examples/product-card-row.tsx?raw"
import CheckoutCardBasicExample from "@/ds-examples/checkout-card-basic"
import checkoutCardBasicExampleSrc from "@/ds-examples/checkout-card-basic.tsx?raw"
import MobileHeaderBasicExample from "@/ds-examples/mobile-header-basic"
import mobileHeaderBasicExampleSrc from "@/ds-examples/mobile-header-basic.tsx?raw"
import MediaHeaderBasicExample from "@/ds-examples/media-header-basic"
import mediaHeaderBasicExampleSrc from "@/ds-examples/media-header-basic.tsx?raw"
import MediaHeaderPurchasedExample from "@/ds-examples/media-header-purchased"
import mediaHeaderPurchasedExampleSrc from "@/ds-examples/media-header-purchased.tsx?raw"
import MediaHeaderMobileExample from "@/ds-examples/media-header-mobile"
import mediaHeaderMobileExampleSrc from "@/ds-examples/media-header-mobile.tsx?raw"
import MediaHeaderPlaylistExample from "@/ds-examples/media-header-playlist"
import mediaHeaderPlaylistExampleSrc from "@/ds-examples/media-header-playlist.tsx?raw"
import ArtistHeaderBasicExample from "@/ds-examples/artist-header-basic"
import artistHeaderBasicExampleSrc from "@/ds-examples/artist-header-basic.tsx?raw"
import MobileHeaderExploreExample from "@/ds-examples/mobile-header-explore"
import mobileHeaderExploreExampleSrc from "@/ds-examples/mobile-header-explore.tsx?raw"
import FooterNavBasicExample from "@/ds-examples/footer-nav-basic"
import footerNavBasicExampleSrc from "@/ds-examples/footer-nav-basic.tsx?raw"
import PageSectionBasicExample from "@/ds-examples/page-section-basic"
import pageSectionBasicExampleSrc from "@/ds-examples/page-section-basic.tsx?raw"
import ItemsBasicExample from "@/ds-examples/items-basic"
import itemsBasicExampleSrc from "@/ds-examples/items-basic.tsx?raw"
import ItemsBuyerExample from "@/ds-examples/items-buyer"
import itemsBuyerExampleSrc from "@/ds-examples/items-buyer.tsx?raw"
import PlayerBarBasicExample from "@/ds-examples/player-bar-basic"
import playerBarBasicExampleSrc from "@/ds-examples/player-bar-basic.tsx?raw"
import PlayerOverlayBasicExample from "@/ds-examples/player-overlay-basic"
import playerOverlayBasicExampleSrc from "@/ds-examples/player-overlay-basic.tsx?raw"
import { LAST_GIT_PUSH, sectionLastChanged, sectionSourceUrl, formatStatusDate } from "./ds-changed"
import { Button, buttonVariants } from "@/components/ui/button"
import { Badge, ContentTypeBadge } from "@/components/ui/badge"
import { StatusBadge } from "@/components/ui/status-badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Input } from "@/components/ui/input"
import { InputSelect } from "@/components/ui/input-select"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox, CheckboxField } from "@/components/ui/checkbox"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { RadioCard, RadioCardGroup } from "@/components/ui/radio-card"
import { Switch } from "@/components/ui/switch"
import { Slider } from "@/components/ui/slider"
import { QtyStepper } from "@/components/ui/qty-stepper"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip"
import { Toggle } from "@/components/ui/toggle"
import { ToggleGroup } from "@/components/ui/toggle-group"
import {
  Collapsible, CollapsibleTrigger, CollapsiblePanel,
} from "@/components/ui/collapsible"
import {
  Accordion, AccordionItem, AccordionTrigger, AccordionPanel,
} from "@/components/ui/accordion"
import {
  Meter, MeterLabel, MeterValue, MeterTrack, MeterIndicator,
} from "@/components/ui/meter"
import {
  Toolbar, ToolbarButton, ToolbarGroup, ToolbarSeparator,
} from "@/components/ui/toolbar"
import { SectionFilter, ShowInApp } from "./section-filter"
import {
  NavigationMenu, NavigationMenuList, NavigationMenuItem,
  NavigationMenuTrigger, NavigationMenuContent, NavigationMenuLink,
  NavigationMenuPopup, NavigationMenuViewport, NavigationMenuPortal,
  NavigationMenuPositioner,
} from "@/components/ui/navigation-menu"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Label } from "@/components/ui/label"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import { Combobox, ComboboxTrigger, ComboboxContent, ComboboxItem } from "@/components/ui/combobox"
import { DatePicker } from "@/components/ui/date-picker"
import { Chip, ChipDismiss, ChipGroup } from "@/components/ui/chip"
import { SingleSelect } from "@/components/ui/single-select"
import {
  AlertCircle, CheckCircle2, Info, Music2, Heart, Share,
  SkipBack, SkipForward, Play, Pause, Shuffle, Repeat,
  Settings, User, LogOut, Upload, MoreHorizontal,
  Plus, Search, ChevronDown, Trash2, Maximize2,
  Radio as RadioIcon, ShoppingBag, Disc3, Disc, CassetteTape, Shirt, Ghost,
  ChevronLeft, ChevronRight, Globe, X, Sun, Moon, MapPin, CircleCheckBig, BookOpen,
  ArrowUpRight,
  ListPlus, ListStart, ListEnd, Mic, Flag, Clock, Lock, ListMusic,
  SquareMousePointer,
} from "lucide-react"
import { NavRow } from "@/components/ui/nav-row"
import { SelectTrackButton } from "@/components/ui/select-track-button"
import { DetailMoreButton, DetailMenuSurface } from "@/components/ui/detail-more-button"
import { SearchPanel } from "@/components/ui/search-panel"
import { UploadMusicDialog } from "@/components/app/upload-music-dialog"
import { ShopMyProductsView } from "@/components/app/shop-my-products"
import { OrdersView } from "@/components/app/orders-view"
import { OrderStatusBadge } from "@/components/ui/order-status-badge"
import { CheckoutCard, CHECKOUTS } from "@/components/app/purchases-view"
import { ShopView } from "@/components/app/shop-view"
import { LibraryAlbumsView } from "@/components/app/library-albums-view"
import { ArtistProfileView, ArtistTopSongsView } from "@/components/app/artist-profile-view"
import { RailListView } from "@/components/app/rail-list-view"
import { railAlbum, railArtist, railPlaylist } from "@/lib/rail-list"
import { AlbumDetailView } from "@/components/app/album-detail-view"
import { PlaylistDetailView } from "@/components/app/playlist-detail-view"
import { LibraryArtistsView, SAVED_ARTISTS } from "@/components/app/library-artists-view"
import { LibraryPlaylistsView, SAVED_PLAYLISTS } from "@/components/app/library-playlists-view"
import { LibrarySongsView, SAVED_SONGS_SEED } from "@/components/app/library-songs-view"
import { ExperimentsView } from "@/components/app/experiments-view"
// Imported after the per-type views so the SAVED_* data modules they
// own are initialised before this combined view (which reads them)
// enters the playlist-catalog import cycle.
import { LibraryAllView } from "@/components/app/library-all-view"
import { DetailActionsProvider } from "@/lib/detail-actions"
import { AlbumCard } from "@/components/ui/album-card"
import { ArtistCard } from "@/components/ui/artist-card"
import { PlaylistCard } from "@/components/ui/playlist-card"
import { ProductCard } from "@/components/ui/product-card"
import { SongListItem, ROW_STEPS } from "@/components/ui/song-list-item"
import { PlayingWave } from "@/components/ui/playing-wave"
import { Spinner } from "@/components/ui/spinner"
import { TopProgressBar } from "@/components/ui/top-progress-bar"
import { PlaylistCardMenuItems } from "@/components/ui/cover-card-menu"
import { CardRail } from "@/components/app/card-rail"
import { SongRail } from "@/components/app/song-rail"
import { PlaylistCreateCard } from "@/components/ui/playlist-create-card"
import { COUNTRY_CODES, countryName } from "@/lib/countries"
import { MultiSelect } from "@/components/ui/multi-select"
import { PlayerProvider } from "@/lib/player"
import { AppPlayer }     from "@/components/app/app-player"
import { Wordmark }      from "@/components/ui/logo"
import DesignSystem      from "./design-system"

// ─── Section heading component ────────────────────────────────────────────────
// `scroll-mt-6` gives the section 24px of breathing room from the top of the
// scroll container when the quick-nav scrolls to it.
type SectionUsage  = ReadonlyArray<{ label: string; href: string }>

/*
 * The ⓘ on a section header. Opens the component's Markdown docs — one file
 * per component under `docs/components/`, rendered with the app's own tokens.
 * Absent until that file is written, so the button is never a dead end.
 */
/* ── Which sections a given shell wants ───────────────────────────────────
 *
 * `ExploreView` is one long document of 78 sections, and that is the right
 * shape for it: the design system reads top to bottom. The prototyper shows
 * the same sections split across tabs, and it would be a mistake to fork the
 * file for that — a copy is how the two drift.
 *
 * So a shell can put a filter in context and `Section` answers it. Nothing is
 * duplicated, and a section that nobody assigns to a tab still exists in the
 * full document rather than disappearing quietly. */
export { SectionFilter }

function Section({
  id, title, usage, children,
}: {
  id:       string
  title:    string
  /** Where this component / pattern is used in the actual prototype.
   *  Rendered as a small muted "Used in: a · b · c" line under the
   *  title so a reader can jump straight from the docs into the
   *  living context. */
  /** Optional override. Normally omitted: the "Used in:" links live in the
   *  component's Markdown frontmatter, like the rest of its prose, so they
   *  stay coupled to the doc instead of being a second copy on this page. */
  usage?:   SectionUsage
  children: React.ReactNode
}) {
  const filter = React.useContext(SectionFilter)
  const showInApp = React.useContext(ShowInApp)
  const docEntry        = componentDoc(id)
  const resolvedUsage   = usage ?? (docEntry?.usage.length ? docEntry.usage : undefined)
  // "Changed …": the last commit that touched this section, from git (per
  // `ds-sources.ts`). null when the section has no mapped file, the file is
  // not committed yet, or git was missing at build.
  const changed         = sectionLastChanged(id)
  // Deep link to this component's source on GitHub (auto-derived).
  const sourceUrl       = sectionSourceUrl(id)
  // A shell that asked for a subset gets a subset. No filter, everything.
  if (filter && !filter(id)) return null
  // The first place the product uses it. Rules (typography, breakpoints) and
  // components nothing uses yet have none, and get no button.
  const inApp = resolvedUsage?.find((u): u is { label: string; href: string } => !!u.href)
  return (
    <section
      id={id}
      className="mb-36 scroll-mt-6"
    >
      <div className="mb-5">
        {/* One line — name and docs, then the auto "Changed …" date + GitHub
             source button pushed to the right. The border sits under
             this row; the "Used in" annotation drops below the line. */}
        <div className="flex items-center gap-2 flex-wrap pb-3 border-b border-border">
          {/* Two steps up the scale: 21px → 24 → 30. A section title was the
              same size as the prose underneath it, so a section read as one
              continuous column and the reader had to find the boundaries by
              the rule alone. `font-medium` stays — it is the heaviest weight
              in the system outside h1. */}
          <p className="text-xlarge font-medium text-foreground">{title}</p>
          {/* Beside the title, not banished to the right rail with the
              metadata: it is the way INTO the section, and the date and the
              GitHub link are things you check on the way out. Only shows once
              `docs/components/<id>.md` exists, so writing the doc is what
              turns it on. */}
          <DocsButton id={id} />
          {showInApp && inApp && (
            <Button variant="secondary" size="sm" title={inApp.label} onClick={() => showInApp(id, inApp)}>
              <SquareMousePointer />
              Show in app
            </Button>
          )}

          {(changed || sourceUrl) && (
            <div className="ml-auto flex items-center gap-2">
              {/* A date alone only raises the question what changed. The
                  tooltip gives the commit's first line, the link its diff. */}
              {changed && (
                <span className="text-small text-muted-foreground tabular-nums">
                  Changed{" "}
                  {changed.url ? (
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <a
                            href={changed.url}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`${formatStatusDate(changed.date)}: ${changed.subject}. Open the diff on GitHub`}
                            className="link-underline text-foreground outline-none focus-ring"
                          />
                        }
                      >
                        {formatStatusDate(changed.date)}
                      </TooltipTrigger>
                      <TooltipContent side="bottom" className="flex-col items-start gap-0.5">
                        <span>{changed.subject}</span>
                        <span className="opacity-70">Open the diff</span>
                      </TooltipContent>
                    </Tooltip>
                  ) : (
                    <span className="text-foreground">{formatStatusDate(changed.date)}</span>
                  )}
                </span>
              )}
              {sourceUrl && (
                <Button
                  variant="secondary"
                  size="sm"
                  // Names the file: this button points at the COMPONENT,
                  // while the one in an Example's `</>` panel points at that
                  // demo's own file. Two links, two different things — and
                  // "GitHub" alone said neither.
                  title={sourceUrl.replace(/^.*\/blob\/main\//, "")}
                  // `nativeButton={false}` because this one is NOT a button:
                  // it renders an `<a>`, and base-ui's button behaviour
                  // (Enter/Space synthesis, the disabled semantics) belongs to
                  // a real `<button>`. Left true, base-ui warns once per
                  // section on every render — 224 of them on a full page.
                  nativeButton={false}
                  render={<a href={sourceUrl} target="_blank" rel="noreferrer" />}
                >
                  Source
                  <ArrowUpRight className="size-3" />
                </Button>
              )}
            </div>
          )}
        </div>
        {resolvedUsage && resolvedUsage.length > 0 && (
          <p className="text-xsmall font-normal text-muted-foreground mt-3">
            <span className="opacity-70">Used in: </span>
            {resolvedUsage.map((u, i) => (
              <span key={u.label}>
                {i > 0 && <span className="opacity-50"> · </span>}
                {/* No `href` → plain text. That is how a component nothing
                    uses yet still ANSWERS "used in", instead of leaving the
                    line out and looking like an oversight. */}
                {u.href ? (
                  <a
                    href={u.href}
                    // In the shell the link opens the App view and outlines the
                    // component there. With a modifier it stays a plain link.
                    onClick={e => {
                      if (!showInApp || e.metaKey || e.ctrlKey || e.shiftKey) return
                      e.preventDefault()
                      showInApp(id, { label: u.label, href: u.href! })
                    }}
                    className="hover:text-foreground link-underline transition-colors"
                  >
                    {u.label}
                  </a>
                ) : (
                  <span className="italic opacity-80">{u.label}</span>
                )}
              </span>
            ))}
          </p>
        )}
        {/* The intro is the doc's LEAD — the first paragraph of
             docs/components/<id>.md — so the page's prose is a slice of the
             single source of truth, never a second copy. A section without
             a doc shows no intro; write the doc to get one. */}
        {docEntry?.lead && (
          <p className="text-base text-muted-foreground mt-4 max-w-2xl text-pretty">
            <MarkdownInline source={docEntry.lead} />
          </p>
        )}
        {/* The doc's `summary` frontmatter — three or four lines for a section
            that is a RULE rather than a component you can look at. Same
            principle as the lead and the "Used in" links: it comes out of the
            MD, so the page cannot hold a version the file does not. The
            Responsive section used to carry a hand-written copy of its own
            table here, in JSX, four bullets deep. */}
        {docEntry?.summary && docEntry.summary.length > 0 && (
          <ul className="mt-4 flex max-w-2xl flex-col gap-1.5 text-small text-muted-foreground">
            {docEntry.summary.map((line, i) => (
              <li key={i} className="flex gap-2">
                <span aria-hidden className="select-none text-border">—</span>
                <span className="text-pretty"><MarkdownInline source={line} /></span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {/* One example's frame used to sit flush against the next one's title,
          so a title read as a caption on the frame above it. 48px between
          consecutive examples — six times the 8px inside a block, so the
          title clearly belongs to what is UNDER it. Scoped to
          example-after-example so prose between two examples keeps its own
          spacing instead of getting both. */}
      <div className="[&>[data-slot=ds-example]+[data-slot=ds-example]]:mt-12">
        {children}
      </div>
    </section>
  )
}

// ─── Quick-nav helper ─────────────────────────────────────────────────────────
// Finds the nearest scrollable ancestor and scrolls *it* directly to the target
// element's offset. More deterministic than `scrollIntoView`, which can pick
// the wrong ancestor when document height shifts (e.g. lazy-mounted overlays
// further down the page).
function scrollToSection(id: string) {
  const target = document.getElementById(id)
  if (!target) return
  let scroller: HTMLElement | null = target.parentElement
  while (scroller) {
    const cs = getComputedStyle(scroller)
    if (/(auto|scroll)/.test(cs.overflowY) && scroller.scrollHeight > scroller.clientHeight) {
      break
    }
    scroller = scroller.parentElement
  }
  if (!scroller) {
    target.scrollIntoView({ block: "start", behavior: "smooth" })
    return
  }
  const SCROLL_MARGIN = 24   // matches `scroll-mt-6` on the Section element
  const top =
    target.getBoundingClientRect().top
    - scroller.getBoundingClientRect().top
    + scroller.scrollTop
    - SCROLL_MARGIN
  smoothScrollTo(scroller, top)
}

// ─── Snappy custom tween ──────────────────────────────────────────────────────
// Native `scrollTo({ behavior: "smooth" })` is a bit sluggish (~500ms, slow
// ease). This runs a short rAF-driven animation with an ease-out curve so the
// jump feels responsive without teleporting.
const SCROLL_DURATION_MS = 280
function smoothScrollTo(scroller: Element, targetTop: number) {
  const startTop = scroller.scrollTop
  const delta    = targetTop - startTop
  if (Math.abs(delta) < 1) return
  const startAt  = performance.now()
  // cubic ease-out: fast start, soft landing
  const ease = (t: number) => 1 - Math.pow(1 - t, 3)
  function step(now: number) {
    const t = Math.min(1, (now - startAt) / SCROLL_DURATION_MS)
    scroller.scrollTop = startTop + delta * ease(t)
    if (t < 1) requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}

function SubLabel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={cn("text-xsmall font-normal text-muted-foreground mb-3", className)}>{children}</p>
  )
}


// ─── Home view ────────────────────────────────────────────────────────────────
// The hero logo tracks the viewport in CSS, not in React — a resize listener
// that re-renders HomeView (every rail, every card) on each pixel made
// window-resizing visibly stutter.
const LOGO_SIZE = "clamp(160px, 20vw, 304px)"

// Curated picks for the Home content rows. Real wiring would pull
// these from "new releases", "editorial picks", and "trending artist"
// feeds — for now we hard-code six per row spanning the same label
// universe as the Library views (Blue Note / Impulse! / Strata-East
// / Justin Time / Evidence / contemporary jazz).
const HOME_NEW_ALBUMS = [
  { id: "h-na-1",  title: "Endlessness",                       artist: "Nala Sinephro",                  cover: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/98/b8/46/98b84638-476a-ea68-151f-e844017594de/5056614798067.png/600x600bb.jpg" },
  { id: "h-na-2",  title: "Promises",                          artist: "Floating Points",                cover: "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/af/dc/6b/afdc6b88-b275-de4e-3098-63dff171dffb/680899009720.jpg/600x600bb.jpg" },
  { id: "h-na-3",  title: "Source",                            artist: "Nubya Garcia",                   cover: "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/01/0b/96/010b9654-4059-150f-8650-38f94faa62cf/20CRGIM21278.rgb.jpg/600x600bb.jpg" },
  { id: "h-na-4",  title: "In These Times",                    artist: "Makaya McCraven",                cover: "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/e8/e0/90/e8e090fb-10ba-a0f8-c719-ce347b658bbc/075597908541.jpg/600x600bb.jpg" },
  { id: "h-na-5",  title: "Black Acid Soul",                   artist: "Lady Blackbird",                 cover: "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/d9/8f/37/d98f3727-0c84-108d-a74e-0bcbf43928c3/4050538709391.jpg/600x600bb.jpg" },
  { id: "h-na-6",  title: "Wisdom of Elders",                  artist: "Shabaka and the Ancestors",      cover: "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/34/9c/a3/349ca34c-87b6-a0a3-874d-a9cb7209dbc3/5060180322892.jpg/600x600bb.jpg" },
  { id: "h-na-7",  title: "Space 1.8",                         artist: "Nala Sinephro",                  cover: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/e4/57/42/e45742d5-0ac5-a3a5-9840-a54b8648d182/0801061032432.png/600x600bb.jpg" },
  { id: "h-na-8",  title: "Black Focus",                       artist: "Yussef Kamaal",                  cover: "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/7a/65/c2/7a65c212-d5b8-2e3c-4d08-77bc4e4a65ac/3614970930488.jpg/600x600bb.jpg" },
  { id: "h-na-9",  title: "We Are Sent Here by History",       artist: "Shabaka and the Ancestors",      cover: "https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/b0/90/1d/b0901d41-49bf-22b9-f7a2-a9e1c15e244b/20UMGIM01600.rgb.jpg/600x600bb.jpg" },
  { id: "h-na-10", title: "Trust in the Lifeforce of the Deep Mystery", artist: "The Comet Is Coming",   cover: "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/3d/9d/36/3d9d36ec-d86c-98ee-e0ea-601fc6e32504/00602577388385.rgb.jpg/600x600bb.jpg" },
  { id: "h-na-11", title: "Black Radio",                       artist: "Robert Glasper",                 cover: "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/cb/c7/1d/cbc71df4-e2b7-4ea4-7edb-563a9aaf7b31/00602537433919.rgb.jpg/600x600bb.jpg" },
  { id: "h-na-12", title: "Under Tangled Silence",             artist: "Djrum",                          cover: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/4a/2d/6f/4a2d6f89-f204-8f91-9812-f9bd203e33b0/cover.jpg/600x600bb.jpg" },
]

const HOME_WEEKLY_ALBUMS = [
  { id: "h-wa-1",  title: "Maiden Voyage",                     artist: "Herbie Hancock",                 cover: "https://is1-ssl.mzstatic.com/image/thumb/Music113/v4/23/49/49/234949c3-db74-f0eb-30f5-d715526e459b/19UMGIM73745.rgb.jpg/600x600bb.jpg" },
  { id: "h-wa-2",  title: "A Love Supreme",                    artist: "John Coltrane",                  cover: "https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/e5/24/aa/e524aacd-467b-66f3-8931-0fcd6750a4b9/08UMGIM07914.rgb.jpg/600x600bb.jpg" },
  { id: "h-wa-3",  title: "Speak No Evil",                     artist: "Wayne Shorter",                  cover: "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/a8/ee/3c/a8ee3cc7-e694-f7e1-5208-2c67f9ae5ed5/13ULAIM49176.rgb.jpg/600x600bb.jpg" },
  { id: "h-wa-4",  title: "Karma",                             artist: "Pharoah Sanders",                cover: "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/01/36/a6/0136a666-36d2-caf1-efb1-da77a646d104/06UMGIM03764.rgb.jpg/600x600bb.jpg" },
  { id: "h-wa-5",  title: "Journey in Satchidananda",          artist: "Alice Coltrane",                 cover: "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/af/5c/40/af5c40a1-54b1-855d-3da2-f875efbd8372/06UMGIM04169.rgb.jpg/600x600bb.jpg" },
  { id: "h-wa-6",  title: "Winter in America",                 artist: "Gil Scott-Heron & Brian Jackson", cover: "https://is1-ssl.mzstatic.com/image/thumb/Music/83/48/94/mzi.olnzcoeq.jpg/600x600bb.jpg" },
  { id: "h-wa-7",  title: "Blue Train",                        artist: "John Coltrane",                  cover: "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/6e/1a/13/6e1a134d-8f6f-d90f-b855-ea69436a2e8b/17UM1IM45370.rgb.jpg/600x600bb.jpg" },
  { id: "h-wa-8",  title: "Cool Struttin'",                    artist: "Sonny Clark",                    cover: "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/d6/a3/1d/d6a31d82-038d-a73f-5452-0380d8bd9bae/00724349532755.jpg/600x600bb.jpg" },
  { id: "h-wa-9",  title: "Out to Lunch",                      artist: "Eric Dolphy",                    cover: "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/d5/f1/41/d5f1417f-9c45-d013-392f-aa6c7c4b494c/13UABIM03210.rgb.jpg/600x600bb.jpg" },
  { id: "h-wa-10", title: "Empyrean Isles",                    artist: "Herbie Hancock",                 cover: "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/3b/30/51/3b305111-c28a-80ad-1f1d-6e89fb4fa2af/13ULAIM49306.rgb.jpg/600x600bb.jpg" },
  { id: "h-wa-11", title: "Glass Bead Game",                   artist: "Clifford Jordan",                cover: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/19/b3/86/19b386e1-550c-0ec4-868b-542cd02bc382/118212.jpg/600x600bb.jpg" },
  { id: "h-wa-12", title: "Musa: Ancestral Streams",           artist: "Stanley Cowell",                 cover: "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/d5/21/70/d5217051-3c92-7ec6-790b-770833a01727/118206.jpg/600x600bb.jpg" },
]

// 2×2 composite covers — reuse a small pool of real album art so
// playlists feel populated. Same labels as the album rows above.
const COMPOSITE_POOL = [
  "https://is1-ssl.mzstatic.com/image/thumb/Music113/v4/23/49/49/234949c3-db74-f0eb-30f5-d715526e459b/19UMGIM73745.rgb.jpg/200x200bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/e5/24/aa/e524aacd-467b-66f3-8931-0fcd6750a4b9/08UMGIM07914.rgb.jpg/200x200bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/01/36/a6/0136a666-36d2-caf1-efb1-da77a646d104/06UMGIM03764.rgb.jpg/200x200bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/6e/1a/13/6e1a134d-8f6f-d90f-b855-ea69436a2e8b/17UM1IM45370.rgb.jpg/200x200bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/d6/a3/1d/d6a31d82-038d-a73f-5452-0380d8bd9bae/00724349532755.jpg/200x200bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/a8/ee/3c/a8ee3cc7-e694-f7e1-5208-2c67f9ae5ed5/13ULAIM49176.rgb.jpg/200x200bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/af/5c/40/af5c40a1-54b1-855d-3da2-f875efbd8372/06UMGIM04169.rgb.jpg/200x200bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/98/b8/46/98b84638-476a-ea68-151f-e844017594de/5056614798067.png/200x200bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/e8/e0/90/e8e090fb-10ba-a0f8-c719-ce347b658bbc/075597908541.jpg/200x200bb.jpg",
  "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/d5/21/70/d5217051-3c92-7ec6-790b-770833a01727/118206.jpg/200x200bb.jpg",
]
const composite = (offset: number) => [0, 3, 5, 7].map(i => COMPOSITE_POOL[(offset + i) % COMPOSITE_POOL.length])

const HOME_WEEKLY_PLAYLISTS = [
  { id: "h-wp-1",  title: "Spiritual Jazz Mornings",       songCount: 42, owned: true,        covers: composite(0) },
  { id: "h-wp-2",  title: "Blue Note Essentials",          songCount: 64, owner: "Sarah K",   covers: composite(1) },
  { id: "h-wp-3",  title: "Late Night Subway",             songCount: 31, owner: "Otto K",    covers: composite(2) },
  { id: "h-wp-4",  title: "London Jazz Renaissance",       songCount: 48, owner: "Ari S",     covers: composite(3) },
  { id: "h-wp-5",  title: "Boogaloo Boulevard",            songCount: 45, owner: "Dante M",   covers: composite(4) },
  { id: "h-wp-6",  title: "Modal Jazz Meditations",        songCount: 51, owner: "Elena P",   covers: composite(5) },
  { id: "h-wp-7",  title: "Impulse! Spiritual Jazz",       songCount: 47, owned: true,        covers: composite(6) },
  { id: "h-wp-8",  title: "Coltrane Years on Impulse",     songCount: 52, owner: "Léa M",     covers: composite(7) },
  { id: "h-wp-9",  title: "Strata-East Deep Cuts",         songCount: 31, owner: "Ingrid H",  covers: composite(8) },
  { id: "h-wp-10", title: "Hard Bop Hustle",               songCount: 67, owner: "Niamh O",   covers: composite(9) },
  { id: "h-wp-11", title: "Smoky Ballads",                 songCount: 34, owned: true,        covers: composite(2) },
  { id: "h-wp-12", title: "Nubya & Friends",               songCount: 19, owner: "Caleb W",   covers: composite(4) },
]

// Artist portraits resolved from Wikipedia (REST page-summary API) by
// `scripts/fetch-wikipedia-artist-images.mjs`. Cases without a
// Wikipedia thumbnail (Nala Sinephro, Yussef Dayes) fall back to a
// deterministic pravatar placeholder so the rail still renders.
const HOME_WEEKLY_ARTISTS = [
  { id: "h-ar-1",  name: "John Coltrane",       image: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/14/John_Coltrane_1963_cropped_ver2.jpg/500px-John_Coltrane_1963_cropped_ver2.jpg" },
  { id: "h-ar-2",  name: "Alice Coltrane",      image: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/bd/Alice_Coltrane_1972.jpg/500px-Alice_Coltrane_1972.jpg" },
  { id: "h-ar-3",  name: "Pharoah Sanders",     image: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ac/Pharoah_Sanders_photo.jpg/500px-Pharoah_Sanders_photo.jpg" },
  { id: "h-ar-4",  name: "Nubya Garcia",        image: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d3/Nubya_Garcia_INNt%C3%B6ne_01.jpg/500px-Nubya_Garcia_INNt%C3%B6ne_01.jpg" },
  { id: "h-ar-5",  name: "Makaya McCraven",     image: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d4/Bobby_Broom_Trio_-_INNt%C3%B6ne_Jazzfestival_2013_Makaye_McCraven.jpg/500px-Bobby_Broom_Trio_-_INNt%C3%B6ne_Jazzfestival_2013_Makaye_McCraven.jpg" },
  { id: "h-ar-6",  name: "Nala Sinephro",       image: "https://i.pravatar.cc/400?u=nala" },
  { id: "h-ar-7",  name: "Floating Points",     image: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/78/Floating_Points_at_Coachella_2017_%28cropped%29.jpg/500px-Floating_Points_at_Coachella_2017_%28cropped%29.jpg" },
  { id: "h-ar-8",  name: "Shabaka Hutchings",   image: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/0e/Shabaka_Hutchings_Sons_of_Kemet_Oslo_Jazzfestival_2018_%28223102%29.jpg/500px-Shabaka_Hutchings_Sons_of_Kemet_Oslo_Jazzfestival_2018_%28223102%29.jpg" },
  { id: "h-ar-9",  name: "Yussef Dayes",        image: "https://i.pravatar.cc/400?u=yussef" },
  { id: "h-ar-10", name: "Robert Glasper",      image: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/15/RG_Trio_3.jpg/500px-RG_Trio_3.jpg" },
  { id: "h-ar-11", name: "Lady Blackbird",      image: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/24/Lady_Blackbird_Paradiso_Amsterdam_26_maart_2022.jpg/500px-Lady_Blackbird_Paradiso_Amsterdam_26_maart_2022.jpg" },
  { id: "h-ar-12", name: "Theon Cross",         image: "https://upload.wikimedia.org/wikipedia/commons/thumb/6/66/Theon_Cross_at_Ljubljana%2C_May_2015.jpg/500px-Theon_Cross_at_Ljubljana%2C_May_2015.jpg" },
]

// Register home-rail albums + playlists so their cards resolve to real
// synthesized detail pages. Runs once at module load.
registerAlbums(
  [...HOME_NEW_ALBUMS, ...HOME_WEEKLY_ALBUMS].map(a => ({
    id: a.id, title: a.title, cover: a.cover, artist: a.artist,
    year: albumMetaFor(a.title).year,
    streamPrice: albumMetaFor(a.title).streamPrice,
    downloadPrice: albumMetaFor(a.title).downloadPrice,
  })),
)
registerPlaylists(
  HOME_WEEKLY_PLAYLISTS.map(p => ({
    id: p.id, title: p.title, covers: p.covers,
    songCount: p.songCount, owner: p.owner, owned: p.owned,
  })),
)

function HomeView({ onNavigate }: { onNavigate: (view: string) => void }) {
  const library  = useUserLibrary()
  const { openAlbum, openPlaylist, openArtist } = useMediaNav()
  // Wrap an album catalog entry into a fully-propped AlbumCard via
  // the shared album-meta lookup. Same helper is reused in album /
  // playlist / artist detail rails so cards render consistently.
  const renderAlbum = (a: { id: string; title: string; artist: string; cover: string }) => {
    const meta  = albumMetaFor(a.title)
    const libId = libraryIdForTitle(a.title)
    const key   = slugify(a.title)
    // Owned only when the store says so. The rails used to paint "Owned" on a
    // fixed list of titles the store didn't know, so the card said Owned and
    // its menu (and the album page) treated it as not bought. The owned
    // releases on Home are real purchases in LIBRARY_SEED instead.
    const owned = library.isPurchased(libId ?? key)
    return (
      <AlbumCard
        cover={a.cover}
        title={a.title}
        artist={a.artist}
        year={meta.year}
        streamPrice={meta.streamPrice}
        downloadPrice={meta.downloadPrice}
        purchased={owned}
        onTitleClick={() => openAlbum(key)}
        onPlay={() => openAlbum(key)}
      />
    )
  }
  return (
    <div className="pt-30 pb-64 max-w-[1480px] min-[1920px]:max-w-[1716px] mx-auto w-full px-page flex flex-col gap-6">
      <div className="flex flex-col items-center gap-28 min-h-[65vh] justify-center">
        <div className="flex flex-col items-center gap-6">
          <Wordmark className="h-4 w-auto" />
          <h1 className="text-[clamp(3.6rem,_5.4vw,_7.2rem)] leading-[1] font-medium text-foreground text-center">The Platform for<br />Independent Music.</h1>
        </div>
        <LogoCarousel size={LOGO_SIZE} />
      </div>
      <p className="text-[clamp(2rem,_3vw,_4rem)] leading-[1.1] font-normal text-foreground mt-16">Built as a non-profit, muza exists to fix streaming's broken economics. Instead of paying artists per click, muza rewards attention — distributing revenue based on actual listening time and direct listener support. Your subscription goes only to the artists you play.</p>
      <p className="text-[clamp(2rem,_3vw,_4rem)] leading-[1.1] font-normal text-foreground mt-10">We combine subscription streaming with direct artist uploads, giving musicians full control over how their music is shared and monetised. Artists retain ownership, receive up to 90–95% of revenue, and are paid directly — no hidden intermediaries.</p>
      <div className="flex justify-center mt-24">
        {/* Padding and type scale with the viewport: at a flat `px-[5.5rem]`
             this button measured 374px wide, so on a 360px phone it hung ~7px
             off BOTH edges. Nothing here scrolls horizontally, so it was
             clipped rather than reachable — but iOS still pans the visual
             viewport when content exceeds it, which is the stray horizontal
             drag on small phones. `max-w-full` is the backstop. */}
        <Button
          size="lg"
          className="max-w-full text-[clamp(1.5rem,_5vw,_2rem)] px-[clamp(2rem,_12vw,_5.5rem)] h-[clamp(4rem,_14vw,_5.5rem)] rounded-full transition-transform duration-300 ease-out hover:transition-transform hover:duration-250 hover:ease-[cubic-bezier(0.22,1.8,0.36,1)] hover:scale-[1.07]"
          onClick={() => onNavigate("Music")}
        >
          Join muza now
        </Button>
      </div>

      {/* Discovery rails — four content rows below the call-to-action.
           The outer `@container` lets CardRail's grid step its column
           count off the row's own width, independent of viewport. */}
      <div className="@container mt-24 flex flex-col gap-8">
        <CardRail title="New Albums" list={{ items: HOME_NEW_ALBUMS.map(a => railAlbum({ ...a, year: albumMetaFor(a.title).year })) }}>
          {HOME_NEW_ALBUMS.map(a => (
            <li key={a.id}>{renderAlbum(a)}</li>
          ))}
        </CardRail>

        <CardRail title="Playlists of the week" list={{ items: HOME_WEEKLY_PLAYLISTS.map(railPlaylist) }}>
          {HOME_WEEKLY_PLAYLISTS.map(p => (
            <li key={p.id}>
              <PlaylistCard
                title={p.title}
                covers={p.covers}
                songCount={p.songCount}
                owner={p.owner}
                owned={p.owned}
                onTitleClick={() => openPlaylist(slugify(p.title))}
                onPlay={() => openPlaylist(slugify(p.title))}
              />
            </li>
          ))}
        </CardRail>

        <CardRail title="Artists of the week" list={{ items: HOME_WEEKLY_ARTISTS.map(railArtist) }}>
          {HOME_WEEKLY_ARTISTS.map(a => (
            <li key={a.id}><ArtistCard name={a.name} image={a.image} onClick={() => openArtist(slugify(a.name))} /></li>
          ))}
        </CardRail>

        <CardRail title="Albums of the week" list={{ items: HOME_WEEKLY_ALBUMS.map(a => railAlbum({ ...a, year: albumMetaFor(a.title).year })) }}>
          {HOME_WEEKLY_ALBUMS.map(a => (
            <li key={a.id}>{renderAlbum(a)}</li>
          ))}
        </CardRail>
      </div>
    </div>
  )
}

// ─── Studio pages ─────────────────────────────────────────────────────────────

// Demo seed for the UserLibraryProvider — first 12 SAVED_ALBUMS ids
// are in the library. a09 and a03 are bought with their files — a09 already
// downloaded on this device, a03 not (offline.ts) — and a02, a05, a08, a12,
// a14 and a18 for listening, so every purchase state (and its menu rows) is
// there out of the box. The rest are saved, not bought. a07 (A Love Supreme) is intentionally
// absent so the buy → purchase flow on the album detail page demonstrates the
// auto-add behavior.
const LIBRARY_SEED = {
  a01: { added: true, purchased: false },
  a02: { added: true, purchased: true, tier: "stream" as const },
  a03: { added: true, purchased: true, tier: "download" as const },
  a04: { added: true, purchased: false },
  a05: { added: true, purchased: true, tier: "stream" as const },
  a06: { added: true, purchased: false },
  a08: { added: true, purchased: true, tier: "stream" as const },
  a09: { added: true, purchased: true, tier: "download" as const },
  a10: { added: true, purchased: false },
  a11: { added: true, purchased: false },
  a12: { added: true, purchased: true, tier: "stream" as const },
  a14: { added: true, purchased: true, tier: "stream" as const },
  a18: { added: true, purchased: true, tier: "stream" as const },
  // Home › New Albums: bought, outside the library catalog, so keyed by the
  // card's title slug (the key AlbumCard and the album page use).
  promises:          { added: true, purchased: true, tier: "stream" as const },
  "black-acid-soul": { added: true, purchased: true, tier: "stream" as const },
}

// Seed for the non-album saved sets so the Artists / Playlists library
// grids open populated. Keyed by slug (same key the detail-page hearts
// use) so toggling a heart off on a detail page removes it from the grid.
const LIBRARY_SAVED_SEED = {
  artist:   Object.fromEntries(SAVED_ARTISTS.map(a => [slugify(a.name), true as const])),
  playlist: Object.fromEntries(SAVED_PLAYLISTS.map(p => [slugify(p.title), true as const])),
  song:     Object.fromEntries(SAVED_SONGS_SEED.map(s => [s.id, s])),
}

// Demo seed for the UserAccountProvider — pre-fills two of the
// A Love Supreme tracks so the "X plays left" affordance has
// something to show. Real wiring would persist these per-account.
const DEMO_PLAY_COUNTS = {
  // Track ids in album-detail-view's ALBUM constant.
  "1": 2,  // Acknowledgement — 2/3 used → "1 play left"
  "2": 3,  // Resolution — already capped → next press paywall
}

const STUDIO_TABS: Record<string, string[]> = {
  Pages:     ["Artists", "Label"],
  Music:     ["My Music", "Upload Music"],
  Analytics: [],
  Shop:      [],
  // Wallet is reachable from the avatar dropdown — kept in the routing
  // table so the `?page=Wallet` URL still works.
  Wallet:    ["Dashboard", "Transfer", "Manage"],
}

function toTabValue(label: string) {
  return label.toLowerCase().replace(/\s+/g, "-")
}

function StudioView({ page, onOpenUpload }: { page: string; onOpenUpload?: () => void }) {
  if (page === "Music")    return <StudioMusicView onOpenUpload={onOpenUpload} />
  if (page === "Analytics") return <ReportView />
  if (page === "Shop")     return <ShopView />

  const tabs = STUDIO_TABS[page] ?? []

  return (
    <Tabs defaultValue={toTabValue(tabs[0])} className="flex flex-col h-full gap-0">

      {/* ── Header + tabs ──────────────────────────────────────────────── */}
      {/* On mobile the frosted MobileAppHeader already shows the page name,
           so the in-page <h1> is hidden to avoid a redundant double title;
           the tab strip stays. */}
      <div className="shrink-0 px-page pt-4 sm:pt-8">
        <div className="hidden sm:flex items-start justify-between gap-6 mb-5">
          <h1 className="text-2xlarge font-medium tracking-tight text-balance">{page}</h1>
        </div>
        <TabsList variant="line" className="gap-0 h-auto pb-0">
          {tabs.map((tab) => (
            <TabsTrigger key={tab} value={toTabValue(tab)} className="flex-none px-4 pb-3 text-small">
              {tab}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>

      {/* ── Tab content ────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-auto">
        {tabs.map((tab) => (
          <TabsContent key={tab} value={toTabValue(tab)} className="h-full">
            {page === "Wallet" && tab === "Dashboard" ? <WalletView />   :
             page === "Wallet" && tab === "Transfer"  ? <TransferView /> :
             page === "Wallet" && tab === "Manage"    ? <ManageV2 />     :
             <div className="px-page py-10"><p className="text-small text-muted-foreground">{tab}</p></div>
            }
          </TabsContent>
        ))}
      </div>

    </Tabs>
  )
}

// ─── Kitchen sink helpers ──────────────────────────────────────────────────────


// Borderless list table — pattern used by Artist › Discography list
// view. Demo wires a small set of releases with hover + active-row
// states + sortable headers + kebab menu.
// ─── Kitchen sink (Explore view) ──────────────────────────────────────────────
export function ExploreView({ showHero = true, showQuickNav = true }: { showHero?: boolean; showQuickNav?: boolean } = {}) {
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState([38])

  return (
    <div>

      {/* ── Hero ──────────────────────────────────────────────────────────── */}
      {showHero && (
      <div className="bg-muted border-b border-border pt-24 pb-[3.75rem]">
        <div className="max-w-[1480px] min-[1920px]:max-w-[1716px] mx-auto px-page flex flex-col gap-3">
          <h1 className="text-5xl font-medium leading-none tracking-[-0.025em]">The muza design system</h1>
          <p className="text-small text-muted-foreground">
            {LAST_GIT_PUSH && (
              <>
                Last pushed to git:{" "}
                <span className="text-foreground tabular-nums">{formatStatusDate(LAST_GIT_PUSH)}</span>.{" "}
              </>
            )}
            Sections with a <span className="text-foreground">New</span> or <span className="text-foreground">Updated</span> badge landed in this release.
          </p>
        </div>
      </div>
      )}

    {/* `@container` is on the inner content wrapper (after the
         page's max-width + padding) so it matches the @container
         scope used by the Library views — same rules, same query
         container width, identical card sizing at any viewport. */}
    <div className="@container max-w-[1480px] min-[1920px]:max-w-[1716px] mx-auto w-full px-page py-10 pb-32">

      {/* Naming convention explainer — visible to readers (not a code comment) */}
      <p className="text-base text-muted-foreground max-w-2xl mb-4 text-pretty">
        Section labels mirror the underlying base-ui primitive name where one exists
        (Button, Dialog, NumberField, …). Pure visual patterns that have no base-ui
        primitive (Badges, Chips, Alerts, Skeleton, Table, Pagination) and
        third-party ones (Command, OTP Input) keep their descriptive name.
      </p>

      {/* Quick nav — hidden when a parent shell (e.g. the dedicated
           `/design-system` route) already supplies its own sidebar
           navigation. */}
      {showQuickNav && (
      <nav className="flex flex-wrap gap-1.5 mb-12">
        {[
          // Section labels mirror the underlying base-ui primitive name where
          // applicable (Button, Dialog, NumberField, AlertDialog, …) so the
          // showcase doubles as a quick lookup of which base-ui component
          // backs each pattern. Custom (non-base-ui) patterns keep their
          // descriptive name (Badges, Chips, etc.).
          "Colors","Typography","Responsive","Button","Toggle","ToggleGroup","Toolbar","Badge","Status Badge","Order Status Badge","Chips",
          "Input","NumberField","Select","Filter Menu","Combobox","Menu","Sort Button","NavigationMenu",
          "DatePicker","Checkbox","Radio Card","Switch","Slider","Meter","Progress","Separator",
          "Avatar","Tabs","Tooltip","Collapsible","Accordion",
          "Album Card","Artist Card","Playlist Card","Song List Item","Product Card","Release Shop","Release Card","Gallery Dots","Page Section","Items","Alerts","AlertDialog","Dialog","Paywall","Drawer","Toast","Skeleton",
          "Popover","Table","List Table","Pagination","Command","OTP Input","Form",
          "Player Bar","Player Overlay",
        ].map((s) => {
          // Lowercase + whitespace-to-dashes → matches each Section id.
          const id = s.toLowerCase().replace(/\s+/g,"-")
          return (
            <button
              key={s}
              type="button"
              onClick={() => scrollToSection(id)}
              className="text-xsmall font-normal text-foreground px-3 py-1.5 rounded-full border border-border hover:bg-secondary transition-colors"
            >
              {s}
            </button>
          )
        })}
      </nav>
      )}

      {/* ══ RESPONSIVE & POINTER ══ */}
      <Section id="responsive" title="Responsive & Pointer">
        {/* NO PROSE HERE. The intro is the doc's lead, the three measures are
            its `summary` frontmatter, and the full account — arithmetic,
            ladders, why the two window gates are not one, the duplication map
            — is docs/components/responsive.md behind ⓘ.

            This section used to hold four JSX bullets restating that table by
            hand. They were not stale, and that was luck: nothing kept them in
            step with `breakpoints.ts` or the MD, so the page could have
            described a ladder the app no longer had. The section states the
            rule, shows it happening, and points. */}
        <ResponsiveLab />

        <p className="text-small text-muted-foreground max-w-2xl">
          Per-component specifics live in each component's section (e.g. <a href="/?page=DesignSystem#card-rail" className="text-primary-text link-underline">Card Rail</a>, <a href="/?page=DesignSystem#song-list-item" className="text-primary-text link-underline">Song List Item</a>, <a href="/?page=DesignSystem#dialog" className="text-primary-text link-underline">Dialog</a>); the sheet rules that span components sit in <a href="/?page=DesignSystem#detail-more-button" className="text-primary-text link-underline">Detail Menu</a> and Dialog.
        </p>
      </Section>

      {/* ══ COLORS ══ */}
      <Section id="colors" title="Colors">
        {/* NO PALETTE HERE. Every value comes from `app.css` via
            `src/lib/tokens.ts`. This section used to carry three hand-kept
            copies of it: the primitive hexes as JSX arrays, and
            `SEMANTIC_TOKENS`, which mapped each token to its primitive by
            hand, once per mode. The chain is already written in the CSS
            (`--primary: var(--muza-brand-500)`), so it is read, not restated. */}
        <TokenEditor />

        {/* The ladders the primitives come from. The editor above answers
            "what is this token"; this answers "why is this step this
            colour" — a hue, a tint and a lightness walking from a top to a
            bottom in a shape, with every step derived rather than picked. */}
        <RampController />
      </Section>

      {/* ══ TYPOGRAPHY ══ */}
      <Section id="typography" title="Typography — Founders Grotesk">
        {/* ── PRIMITIVES ─────────────────────────────────────────────────
             Raw pixel values from Figma. Components should NOT reference
             these directly — use the semantic alias table below when one
             exists for the size you need. */}
        <p className="text-small font-medium text-muted-foreground mb-1">Primitives</p>
        <p className="text-xsmall font-normal text-muted-foreground mb-5">
          Raw font-size values. Used directly only when no semantic alias fits (large display headings).
          Display sizes <code className="font-mono text-xsmall">text-2xl</code>–<code className="font-mono text-xsmall">text-9xl</code> are <span className="text-foreground">fluid</span> — they clamp from a mobile floor up to the listed max across a 360→1280px viewport.
        </p>
        <div className="flex gap-6 pb-2 border-b border-border">
          <span className="w-32 shrink-0 text-xsmall text-muted-foreground">Primitive</span>
          <span className="w-28 shrink-0 text-xsmall text-muted-foreground">Value (px)</span>
          <span className="flex-1 text-xsmall text-muted-foreground">Example</span>
        </div>
        <div className="flex flex-col divide-y divide-border">
          {[
            { token: "text-9xl",  px: "84–200" },
            { token: "text-8xl",  px: "72–160" },
            { token: "text-7xl",  px: "62–128" },
            { token: "text-6xl",  px: "52–96" },
            { token: "text-5xl",  px: "44–72" },
            { token: "text-4xl",  px: "38–60" },
            { token: "text-3xl",  px: "34–48" },
            { token: "text-2xl",  px: "32–36" },
            { token: "text-xl",   px: 30 },
            { token: "text-lg",   px: 24 },
            { token: "text-base", px: 21 },
            { token: "text-sm",   px: 19 },
            { token: "text-xs",   px: 17 },
            { token: "text-xxs",  px: 15 },
            { token: "text-3xs",  px: 13 },
          ].map(({ token, px }) => (
            <div key={token} className="flex items-baseline gap-6 py-4">
              <span className="w-32 shrink-0 text-small font-normal">{token}</span>
              <span className="w-28 shrink-0 text-xsmall text-muted-foreground tabular-nums">{px}px</span>
              <div className="flex-1 min-w-0">
                <p className={`${token} font-normal leading-none truncate`}>Discover Music</p>
              </div>
            </div>
          ))}
        </div>

        {/* ── SEMANTIC ALIASES ───────────────────────────────────────────
             These are what product code should use by default. Each alias
             is a `var(--text-*)` reference in app.css — never a raw px. */}
        <p className="text-small font-medium text-muted-foreground mt-10 mb-1">Semantic aliases</p>
        <p className="text-xsmall font-normal text-muted-foreground mb-5">
          Default choice in product code. Each alias resolves to a primitive via <code className="font-mono text-xsmall">var()</code> — never a hardcoded px.
        </p>
        <div className="flex gap-6 pb-2 border-b border-border">
          <span className="w-32 shrink-0 text-xsmall text-muted-foreground">Alias</span>
          <span className="w-32 shrink-0 text-xsmall text-muted-foreground">→ Primitive</span>
          <span className="w-28 shrink-0 text-xsmall text-muted-foreground">Resolved</span>
          <span className="flex-1 text-xsmall text-muted-foreground">Example</span>
        </div>
        <div className="flex flex-col divide-y divide-border">
          {[
            { alias: "text-4xlarge", primitive: "text-4xl",  px: "38–60", weight: "font-medium",   sample: "Discover Music" },
            { alias: "text-3xlarge", primitive: "text-3xl",  px: "34–48", weight: "font-medium",   sample: "Featured Releases" },
            { alias: "text-2xlarge", primitive: "text-2xl",  px: "32–36", weight: "font-medium",   sample: "Top Playlists" },
            { alias: "text-xlarge",  primitive: "text-xl",   px: 30, weight: "font-medium",   sample: "Album of the Week" },
            { alias: "text-large",   primitive: "text-lg",   px: 24, weight: "font-medium",   sample: "Dialog titles, lead paragraphs." },
            { alias: "text-base",    primitive: "text-base", px: 21, weight: "font-normal",   sample: "Card-rail titles, lead paragraphs.", note: "this 21px step's semantic name equals its token name — use text-base (it's a sanctioned semantic token)." },
            { alias: "text-small",   primitive: "text-sm",   px: 19, weight: "font-normal",   sample: "Descriptions, body text, song-list rows." },
            { alias: "text-xsmall",  primitive: "text-xs",   px: 17, weight: "font-normal",   sample: "Media-card title + meta, table rows, helper text." },
            { alias: "text-2xsmall", primitive: "text-xxs",  px: 15, weight: "font-normal",   sample: "Badges, chips, captions, meta.", note: "the floor for anything read as language." },
            { alias: "text-3xsmall", primitive: "text-3xs", px: 13, weight: "font-normal",   sample: "oklch(99.81% 0.0053 118.5)", note: "MONOSPACE DATA ONLY — a token name, a value, a class string in a reference table. Never prose, a label or a control." },
          ].map(({ alias, primitive, px, weight, sample, note }) => (
            <div key={alias} className="flex items-baseline gap-6 py-4">
              <span className="w-32 shrink-0 text-small font-normal">{alias}</span>
              <span className="w-32 shrink-0 text-xsmall text-muted-foreground">{primitive}</span>
              <span className="w-28 shrink-0 text-xsmall text-muted-foreground tabular-nums">{px}px</span>
              <div className="flex-1 min-w-0">
                <p className={`${alias} ${weight} leading-normal text-foreground truncate`}>{sample}</p>
                {note && (
                  <p className="text-2xsmall text-muted-foreground/70 mt-1 italic truncate">{note}</p>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Font weights */}
        <p className="text-xsmall font-normal text-muted-foreground mt-10 mb-4">Font weights — Founders Grotesk at text-large (24px)</p>
        <div className="flex flex-col divide-y divide-border">
          {[
            { label: "Regular",  cls: "font-normal",               val: "400", note: "default",             noteCls: "text-success" },
            { label: "Medium",   cls: "font-medium",               val: "500", note: "emphasis & headlines", noteCls: "text-success" },
            { label: "Semibold", cls: "font-semibold line-through", val: "600", note: "hardly ever",         noteCls: "text-warning-ink" },
            { label: "Bold",     cls: "font-bold line-through",     val: "700", note: "never",               noteCls: "text-red-600 dark:text-red-400" },
          ].map(({ label, cls, val, note, noteCls }) => (
            <div key={label} className="flex items-center gap-6 py-3.5">
              <div className="w-40 shrink-0">
                <span className="text-small font-normal">{label}</span>
                <span className="block text-xsmall text-muted-foreground mt-0.5">font-weight: {val}</span>
                <span className={`block text-xsmall mt-0.5 ${noteCls}`}>{note}</span>
              </div>
              <p className={`text-large ${cls}`}>Upload your tracks and get paid fairly.</p>
            </div>
          ))}
        </div>

        {/* The second face. Sans is everything the product says; Mono is the
            one signal that a string is meant to be read literally and typed
            back exactly — so it is code, and nothing but code. */}
        <p className="text-xsmall font-normal text-muted-foreground mt-10 mb-4">Founders Grotesk Mono — the second face, and only for code</p>
        <div className="flex flex-col gap-3">
          <p className="text-small font-normal">
            Anything printed as code wears the Mono cut:{" "}
            <code className="font-mono text-2xsmall font-normal px-1 rounded-sm bg-muted">useIsMobile</code>{" "}
            in a sentence, a class string in a table, a fenced block. Regular
            weight only — a synthesised bold would break the fixed advance
            width that is the point of the face.
          </p>
          <pre className="overflow-x-auto rounded-lg border border-border bg-muted p-3 text-2xsmall leading-5 text-foreground">
            <code>{`--font-sans: "Founders Grotesk", ui-sans-serif, system-ui, sans-serif;
--font-mono: "Founders Grotesk Mono", ui-monospace, "SF Mono", monospace;`}</code>
          </pre>
        </div>

      </Section>

      {/* ══ BUTTONS ══ */}
      <Section id="button" title="Button">
        <Example
          title="Variants × sizes — text and icon-only"
          doc="button"
          /* No width picker: a Button takes its size from a prop and renders
             identically at 320 and at 1920. Chips here would advertise a
             responsiveness it does not have and send the reader looking for a
             difference between two chips that is not there.

             And no frame either. A frame is a claim that the component has an
             EDGE worth showing — a card, a dialog, a rail that reacts to its
             container. A row of buttons has none: it sizes from a prop, so
             the box invents a container the button never has and asks the
             reader to look at a rectangle that means nothing. `align="left"`
             for the same reason: a catalogue is a list, and centring it made
             the rows drift with the widest label. */
          responsive={false}
          code={buttonBasicExampleSrc}
          codePath="src/ds-examples/button-basic.tsx"
        >
          <ButtonBasicExample />
        </Example>

        {/* Everything else is a CATALOGUE — you scan it for the one you need
            rather than study it — so it sits outside the frame, on the page's
            own background, with no rules between the rows. */}
        <Example
          title="Sizes · icon-only · states"
          doc="button"
          responsive={false}
          frameless
          align="stretch"
          code={buttonCatalogueExampleSrc}
          codePath="src/ds-examples/button-catalogue.tsx"
        >
          <ButtonCatalogueExample />
        </Example>
      </Section>

      {/* ══ BADGES ══ */}
      {/* ══ SPLIT BUTTON ══ */}
      <Section id="split-button" title="Split Button">
        <Example
          title="Primary lg · secondary default · outline sm"
          doc="split-button"
          align="center"
          code={splitButtonBasicExampleSrc}
          codePath="src/ds-examples/split-button-basic.tsx"
        >
          <SplitButtonBasicExample />
        </Example>
      </Section>

      {/* ══ TOGGLE ══ */}
      <Section id="toggle" title="Toggle">
        <Example
          title="States · standalone sizes"
          doc="toggle"
          align="center"
          code={toggleBasicExampleSrc}
          codePath="src/ds-examples/toggle-basic.tsx"
        >
          <ToggleBasicExample />
        </Example>
      </Section>

      {/* ══ TOGGLE GROUP ══ */}
      <Section id="togglegroup" title="ToggleGroup">
        <Example
          title="View mode · search scope · theme · multi-select"
          doc="togglegroup"
          align="center"
          code={toggleGroupBasicExampleSrc}
          codePath="src/ds-examples/togglegroup-basic.tsx"
        >
          <ToggleGroupBasicExample />
        </Example>
        <Example
          title="Sizes — sm · default · lg"
          doc="togglegroup"
          align="center"
          code={toggleGroupSizesExampleSrc}
          codePath="src/ds-examples/togglegroup-sizes.tsx"
        >
          <ToggleGroupSizesExample />
        </Example>
      </Section>

      {/* ══ TOOLBAR ══ */}
      <Section id="toolbar" title="Toolbar">
        <Example
          title="Groups · separators"
          doc="toolbar"
          align="center"
          code={toolbarBasicExampleSrc}
          codePath="src/ds-examples/toolbar-basic.tsx"
        >
          <ToolbarBasicExample />
        </Example>
      </Section>

      {/* ══ BADGE (base + content type) ══ */}
      <Section id="badge" title="Badge">
        <Example
          title="Variants · content type"
          doc="badge"
          align="center"
          code={badgeBasicExampleSrc}
          codePath="src/ds-examples/badge-basic.tsx"
        >
          <BadgeBasicExample />
        </Example>
      </Section>

      {/* ══ STATUS BADGE (privacy) ══ */}
      <Section id="status-badge" title="Status Badge">
        <Example
          title="Public ⇄ private — click to switch"
          doc="status-badge"
          align="center"
          code={statusBadgeBasicExampleSrc}
          codePath="src/ds-examples/status-badge-basic.tsx"
        >
          <StatusBadgeBasicExample />
        </Example>
      </Section>

      {/* ══ ORDER STATUS BADGE (shop) ══ */}
      <Section id="order-status-badge" title="Order Status Badge">
        <Example
          title="All statuses · interactive transitions"
          doc="order-status-badge"
          align="center"
          code={orderStatusBadgeBasicExampleSrc}
          codePath="src/ds-examples/order-status-badge-basic.tsx"
        >
          <OrderStatusBadgeBasicExample />
        </Example>
      </Section>

      {/* ══ PURCHASED BADGE ══ */}
      <Section id="purchased-badge" title="Purchased Badge">
        <Example
          title="Header size · card-row size"
          doc="purchased-badge"
          align="center"
          code={purchasedBadgeBasicExampleSrc}
          codePath="src/ds-examples/purchased-badge-basic.tsx"
        >
          <PurchasedBadgeBasicExample />
        </Example>
      </Section>

      {/* ══ CHIPS ══ */}
      <Section id="chips" title="Chips">
        <Example
          title="Filter · outline active · dismissible"
          doc="chips"
          align="center"
          code={chipsBasicExampleSrc}
          codePath="src/ds-examples/chips-basic.tsx"
        >
          <ChipsBasicExample />
        </Example>
        <Example
          title="Count pills — md and sm"
          doc="chips"
          align="center"
          code={chipsCountExampleSrc}
          codePath="src/ds-examples/chips-count.tsx"
        >
          <ChipsCountExample />
        </Example>
      </Section>

      {/* ══ INPUT ══ */}
      <Section id="input" title="Input">
        <Example
          title="Field · hint · error · search"
          doc="input"
          align="center"
          code={inputBasicExampleSrc}
          codePath="src/ds-examples/input-basic.tsx"
        >
          <InputBasicExample />
        </Example>

        <Example
          title="One size ladder — every control, every step"
          doc="input"
          align="center"
          code={controlSizeLadderExampleSrc}
          codePath="src/ds-examples/control-size-ladder.tsx"
        >
          <ControlSizeLadderExample />
        </Example>

        <Example
          title="Composed — with action · InputSelect · Textarea"
          doc="input"
          align="center"
          code={inputComposedExampleSrc}
          codePath="src/ds-examples/input-composed.tsx"
        >
          <InputComposedExample />
        </Example>
      </Section>

      {/* ══ CHIP INPUT ══ */}
      <Section id="chip-input" title="Chip Input">
        <Example
          title="Chips above · ChipInput below"
          doc="chip-input"
          align="center"
          code={chipInputBasicExampleSrc}
          codePath="src/ds-examples/chip-input-basic.tsx"
        >
          <ChipInputBasicExample />
        </Example>
      </Section>

      {/* ══ QTY STEPPER ══ */}
      <Section id="numberfield" title="NumberField">
        <Example
          title="Sizes · boundary · disabled · block in a grid"
          doc="numberfield"
          align="center"
          code={numberFieldBasicExampleSrc}
          codePath="src/ds-examples/numberfield-basic.tsx"
        >
          <NumberFieldBasicExample />
        </Example>
      </Section>

      {/* ══ SELECT ══ */}
      <Section id="select" title="Select">
        <Example
          title="Trigger · popup · groups"
          doc="select"
          align="center"
          code={selectBasicExampleSrc}
          codePath="src/ds-examples/select-basic.tsx"
        >
          <SelectBasicExample />
        </Example>
      </Section>

      {/* ══ MULTI SELECT ══
           base-ui `Menu` with left-checkbox items + pill trigger,
           count badge, and a clear-all row. */}
      <Section id="multi-select" title="MultiSelect">
        <Example
          title="Filter row — active · searchable · idle"
          doc="multi-select"
          align="center"
          code={multiSelectBasicExampleSrc}
          codePath="src/ds-examples/multi-select-basic.tsx"
          // The popup is a DropdownMenu, a bottom sheet below the
          // presentation gate — window wide, over the tab bar.
          bleed={w => w < 640}
        >
          <MultiSelectBasicExample />
        </Example>
      </Section>

      {/* ══ PICKER ══ */}
      <Section id="single-select" title="SingleSelect">
        <Example
          title="Sort trigger · fixed label · no icon"
          doc="single-select"
          align="center"
          code={singleSelectBasicExampleSrc}
          codePath="src/ds-examples/single-select-basic.tsx"
          // The menu is a DropdownMenu, a bottom sheet below the
          // presentation gate — window wide, over the tab bar.
          bleed={w => w < 640}
        >
          <SingleSelectBasicExample />
        </Example>
      </Section>

      {/* ══ COMBOBOX ══ */}
      <Section id="combobox" title="Combobox">
        <Example
          title="Country · Artist — filtering with `items`"
          doc="combobox"
          align="center"
          code={comboboxBasicExampleSrc}
          codePath="src/ds-examples/combobox-basic.tsx"
        >
          <ComboboxBasicExample />
        </Example>
      </Section>

      {/* ══ MENU ══ */}
      <Section id="menu" title="Menu">
        <Example
          title="Account menu · row “…”"
          doc="menu"
          align="center"
          code={menuBasicExampleSrc}
          codePath="src/ds-examples/menu-basic.tsx"
          // Below the presentation gate the menu is a bottom sheet: window
          // wide, over the tab bar — so the frame draws no gutters there.
          bleed={w => w < 640}
        >
          <MenuBasicExample />
        </Example>
      </Section>

      {/* ══ DETAIL "…" MENU — advanced bottom sheet ══ */}
      <Section id="detail-more-button" title="Detail Menu">
        <Example
          title="Album — the live menu"
          doc="detail-more-button"
          align="center"
          code={detailMenuBasicExampleSrc}
          codePath="src/ds-examples/detail-menu-basic.tsx"
          // Below the presentation gate the surface is a bottom sheet: window
          // wide, over the tab bar — so the frame draws no gutters there.
          bleed={w => w < 640}
        >
          <DetailMenuBasicExample />
        </Example>

        <p className="text-base text-muted-foreground mb-5 max-w-2xl">
          <code className="text-xsmall font-normal font-mono px-1 rounded-sm bg-muted">DetailMoreButton</code> — the
          overflow affordance on media detail pages. <span className="text-foreground">Window-aware</span>{" "}
          (<code className="text-xsmall font-normal font-mono px-1 rounded-sm bg-muted">useIsMobile</code>, the 640 presentation gate — inside the frame above, the window chip):
          desktop opens an anchored <a href="/?page=DesignSystem#menu" className="text-primary-text link-underline">dropdown</a>;
          phones open an <span className="text-foreground">advanced bottom sheet</span> — one action model, two surfaces.
        </p>
        <ul className="text-base text-muted-foreground flex flex-col gap-1.5 mb-6 max-w-2xl list-disc pl-5">
          <li><span className="text-foreground">Rich header</span> — <code className="text-xsmall font-normal font-mono px-1 rounded-sm bg-muted">MenuCover</code> (square cover · 2×2 playlist collage · round artist avatar, 72px ≈ the three text lines) + title + <code className="text-xsmall font-normal font-mono px-1 rounded-sm bg-muted">ContentTypeBadge</code> + meta.</li>
          <li><span className="text-foreground">Quick actions</span> — icon-over-label pills (<code className="text-xsmall font-normal font-mono px-1 rounded-sm bg-muted">flex-1 rounded-2xl bg-secondary</code>): Share · <span className="text-foreground">Save</span> · (Edit / Play radio …).</li>
          <li><span className="text-foreground">Grouped rows</span> — 44px tap targets split by <code className="text-xsmall font-normal font-mono px-1 rounded-sm bg-muted">h-px bg-border</code> dividers; the destructive row (Delete) is last.</li>
          <li><span className="text-foreground">Store-bound Save.</span> The Save pill reads the live library and flips to <span className="text-foreground">Remove</span> (filled heart) — in sync with the header/card hearts. See <a href="/?page=DesignSystem#song-list-item" className="text-primary-text link-underline">Save to library</a>.</li>
        </ul>

        <div className="flex flex-wrap items-start gap-8">
          {/* Live trigger — desktop dropdown variant. */}
          <div className="flex flex-col gap-2">
            <SubLabel>Live · desktop dropdown</SubLabel>
            <div className="flex items-center gap-2 rounded-xl border border-border p-3">
              <DetailMoreButton kind="album" title="A Love Supreme" subtitle="John Coltrane" meta="1965"
                cover="https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/e5/24/aa/e524aacd-467b-66f3-8931-0fcd6750a4b9/08UMGIM07914.rgb.jpg/120x120bb.jpg"
                triggerVariant="outline" triggerSize="icon" />
              <span className="text-2xsmall text-muted-foreground">open me →</span>
            </div>
          </div>

          {/* The phone sheet, open — the real surface, forced to a 375px
              window through WindowWidthContext (the same override the frame
              above uses), so nothing here is hand-built. Playlist variant:
              2×2 collage cover, "Play radio" quick action. */}
          <div className="flex flex-col gap-2">
            <SubLabel>Phone bottom sheet · playlist variant (window forced to 375)</SubLabel>
            <div className="w-[340px]">
              <WindowWidthContext.Provider value={375}>
                <DetailMenuSurface
                  kind="playlist"
                  title="Late Night Improvisations"
                  subtitle="by Jules"
                  meta="8 tracks"
                  covers={[
                    "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/01/36/a6/0136a666-36d2-caf1-efb1-da77a646d104/06UMGIM03764.rgb.jpg/120x120bb.jpg",
                    "https://is1-ssl.mzstatic.com/image/thumb/Music113/v4/23/49/49/234949c3-db74-f0eb-30f5-d715526e459b/19UMGIM73745.rgb.jpg/120x120bb.jpg",
                    "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/a8/ee/3c/a8ee3cc7-e694-f7e1-5208-2c67f9ae5ed5/13ULAIM49176.rgb.jpg/120x120bb.jpg",
                    "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/d6/a3/1d/d6a31d82-038d-a73f-5452-0380d8bd9bae/00724349532755.jpg/120x120bb.jpg",
                  ]}
                  libraryType="playlist"
                  libraryId="late-night-improvisations"
                  libraryName="Late Night Improvisations"
                  onGoToArtist={() => {}}
                  onPlayRadio={() => {}}
                />
              </WindowWidthContext.Provider>
            </div>
          </div>
        </div>
      </Section>

      {/* ══ NAV ROW ══ */}
      <Section id="nav-row" title="Nav Row">
        <Example
          title="Browse entry points"
          doc="nav-row"
          align="stretch"
          code={navRowBasicExampleSrc}
          codePath="src/ds-examples/nav-row-basic.tsx"
        >
          <NavRowBasicExample />
        </Example>
      </Section>

      {/* ══ NAVIGATION MENU ══ */}
      <Section id="navigationmenu" title="NavigationMenu">
        <Example
          title="Discover · Studio"
          doc="navigationmenu"
          align="center"
          code={navigationMenuBasicExampleSrc}
          codePath="src/ds-examples/navigationmenu-basic.tsx"
        >
          <NavigationMenuBasicExample />
        </Example>
      </Section>

      {/* ══ DATE PICKER ══ */}
      <Section id="datepicker" title="DatePicker">
        <Example
          title="Fields · open the calendar"
          doc="datepicker"
          align="center"
          code={datePickerBasicExampleSrc}
          codePath="src/ds-examples/datepicker-basic.tsx"
        >
          <DatePickerBasicExample />
        </Example>
      </Section>

      {/* ══ CHECKBOX & RADIO ══ */}
      <Section id="checkbox" title="Checkbox & Radio">
        <Example
          title="Checkbox · field · radio group"
          doc="checkbox"
          align="center"
          code={checkboxBasicExampleSrc}
          codePath="src/ds-examples/checkbox-basic.tsx"
        >
          <CheckboxBasicExample />
        </Example>
      </Section>

      {/* ══ SELECT TRACK ══ */}
      <Section id="select-track" title="Select Track">
        <Example
          title="Track rows — tap to pick"
          doc="select-track"
          align="stretch"
          code={selectTrackBasicExampleSrc}
          codePath="src/ds-examples/select-track-basic.tsx"
        >
          <SelectTrackBasicExample />
        </Example>
      </Section>

      {/* ══ RADIO CARD ══ */}
      <Section id="radio-card" title="Radio Card">
        <Example
          title="Monetisation — plain card · card with a children band"
          doc="radio-card"
          align="stretch"
          code={radioCardBasicExampleSrc}
          codePath="src/ds-examples/radio-card-basic.tsx"
        >
          <RadioCardBasicExample />
        </Example>
      </Section>

      {/* ══ SWITCH ══ */}
      <Section id="switch" title="Switch">
        <Example
          title="Sizes · the setting row"
          doc="switch"
          align="center"
          code={switchBasicExampleSrc}
          codePath="src/ds-examples/switch-basic.tsx"
        >
          <SwitchBasicExample />
        </Example>
      </Section>

      {/* ══ SLIDER ══ */}
      <Section id="slider" title="Slider">
        <Example
          title="Horizontal · vertical (player volume)"
          doc="slider"
          align="stretch"
          code={sliderBasicExampleSrc}
          codePath="src/ds-examples/slider-basic.tsx"
        >
          <SliderBasicExample />
        </Example>
      </Section>

      {/* ══ PROGRESS ══ */}
      <Section id="progress" title="Progress">
        <Example
          doc="progress"
          align="stretch"
          code={progressBasicExampleSrc}
          codePath="src/ds-examples/progress-basic.tsx"
        >
          <ProgressBasicExample />
        </Example>
      </Section>

      {/* ══ METER ══ */}
      <Section id="meter" title="Meter">
        <Example
          doc="meter"
          align="stretch"
          code={meterBasicExampleSrc}
          codePath="src/ds-examples/meter-basic.tsx"
        >
          <MeterBasicExample />
        </Example>
      </Section>

      {/* ══ SPINNER ══ */}
      <Section id="spinner" title="Spinner">
        <Example
          doc="spinner"
          align="center"
          code={spinnerBasicExampleSrc}
          codePath="src/ds-examples/spinner-basic.tsx"
        >
          <SpinnerBasicExample />
        </Example>
      </Section>

      {/* ══ TOP PROGRESS BAR ══ */}
      <Section id="top-progress-bar" title="Top Progress Bar">
        <Example
          doc="top-progress-bar"
          align="center"
          code={topProgressBarBasicExampleSrc}
          codePath="src/ds-examples/top-progress-bar-basic.tsx"
        >
          <TopProgressBarBasicExample />
        </Example>
      </Section>

      {/* ══ OFFLINE BANNER ══ */}
      <Section id="offline-banner" title="Offline Banner">
        <Example
          title="Forced on — in the app it follows the connection"
          doc="offline-banner"
          align="stretch"
          code={offlineBannerBasicExampleSrc}
          codePath="src/ds-examples/offline-banner-basic.tsx"
        >
          <OfflineBannerBasicExample />
        </Example>
      </Section>

      {/* ══ STEPPER ══ */}
      <Section id="stepper" title="Stepper">
        <Example
          title="Four steps, in a row of their own"
          doc="stepper"
          align="stretch"
          code={stepperBasicExampleSrc}
          codePath="src/ds-examples/stepper-basic.tsx"
        >
          <StepperBasicExample />
        </Example>
      </Section>

      {/* ══ GALLERY DOTS ══ */}
      <Section id="gallery-dots" title="Gallery Dots">
        <Example
          doc="gallery-dots"
          code={galleryDotsBasicExampleSrc}
          codePath="src/ds-examples/gallery-dots-basic.tsx"
        >
          <GalleryDotsBasicExample />
        </Example>
      </Section>

      {/* ══ SEPARATOR ══ */}
      <Section id="separator" title="Separator">
        <Example
          doc="separator"
          align="stretch"
          code={separatorBasicExampleSrc}
          codePath="src/ds-examples/separator-basic.tsx"
        >
          <SeparatorBasicExample />
        </Example>
      </Section>

      {/* ══ AVATAR ══ */}
      <Section id="avatar" title="Avatar">
        <Example
          doc="avatar"
          align="center"
          code={avatarBasicExampleSrc}
          codePath="src/ds-examples/avatar-basic.tsx"
        >
          <AvatarBasicExample />
        </Example>
      </Section>

      {/* ══ USER AVATAR (placeholder palette) ══ */}
      <Section id="user-avatar" title="User Avatar">
        <div className="flex flex-col gap-12">
          <Example
            title="Sizes, and initials from the username"
            doc="user-avatar"
            align="center"
            code={userAvatarBasicExampleSrc}
            codePath="src/ds-examples/user-avatar-basic.tsx"
          >
            <UserAvatarBasicExample />
          </Example>
          <Example
            title={`Palette — ${AVATAR_PALETTE.length} colours`}
            doc="user-avatar"
            align="center"
            code={userAvatarPaletteExampleSrc}
            codePath="src/ds-examples/user-avatar-palette.tsx"
          >
            <UserAvatarPaletteExample />
          </Example>
        </div>
      </Section>

      {/* ══ TABS ══ */}
      <Section id="tabs" title="Tabs">
        <div className="flex flex-col gap-12">
          <Example
            title="Segment · line · pill"
            doc="tabs"
            align="stretch"
            code={tabsBasicExampleSrc}
            codePath="src/ds-examples/tabs-basic.tsx"
          >
            <TabsBasicExample />
          </Example>
          <Example
            title="Segment sizes — sm · default · lg"
            doc="tabs"
            align="stretch"
            code={tabsSizesExampleSrc}
            codePath="src/ds-examples/tabs-sizes.tsx"
          >
            <TabsSizesExample />
          </Example>
        </div>
      </Section>

      {/* ══ TOOLTIP ══ */}
      <Section id="tooltip" title="Tooltip">
        <Example
          doc="tooltip"
          align="center"
          code={tooltipBasicExampleSrc}
          codePath="src/ds-examples/tooltip-basic.tsx"
        >
          <TooltipBasicExample />
        </Example>
      </Section>

      {/* ══ COLLAPSIBLE ══ */}
      <Section id="collapsible" title="Collapsible">
        <Example
          doc="collapsible"
          align="stretch"
          code={collapsibleBasicExampleSrc}
          codePath="src/ds-examples/collapsible-basic.tsx"
        >
          <CollapsibleBasicExample />
        </Example>
      </Section>

      {/* ══ ACCORDION ══ */}
      <Section id="accordion" title="Accordion">
        <Example
          doc="accordion"
          align="stretch"
          code={accordionBasicExampleSrc}
          codePath="src/ds-examples/accordion-basic.tsx"
        >
          <AccordionBasicExample />
        </Example>
      </Section>

      {/* ══ ALBUM CARD ══ */}
      {/*
        Reusable album tile — square cover + title + artist subtitle.
        Hover reveals: Add (+) / More (⋯) bottom-left, Play (▶)
        bottom-right. `owned` swaps Add for Edit (✏️) so artist-owned
        listings get the right affordance. Figma:
          · Type=Album        (default + hover overlay)
          · Type=My Album     (owned variant — pencil instead of plus)
      */}
      <Section id="album-card" title="Album Card">
        <Example
          title="States — free · stream · owned"
          doc="album-card"
          defaultWidth="375"
          align="stretch"
          code={albumCardBasicExampleSrc}
          codePath="src/ds-examples/album-card-basic.tsx"
        >
          <AlbumCardBasicExample />
        </Example>

        <Example
          title="Long title · owned · missing artwork"
          doc="album-card"
          defaultWidth="375"
          align="stretch"
          code={albumCardVariantsExampleSrc}
          codePath="src/ds-examples/album-card-variants.tsx"
        >
          <AlbumCardVariantsExample />
        </Example>
      </Section>

      {/* ══ ARTIST CARD ══ */}
      <Section id="artist-card" title="Artist Card">
        <Example
          title="Library grid — portraits and the no-photo fallback"
          doc="artist-card"
          defaultWidth="375"
          align="stretch"
          code={artistCardBasicExampleSrc}
          codePath="src/ds-examples/artist-card-basic.tsx"
        >
          <ArtistCardBasicExample />
        </Example>
      </Section>

      {/* ══ PLAYLIST CARD ══ */}
      <Section id="playlist-card" title="Playlist Card">
        <Example
          title="Library grid — create tile · owned · saved"
          doc="playlist-card"
          defaultWidth="375"
          align="stretch"
          code={playlistCardBasicExampleSrc}
          codePath="src/ds-examples/playlist-card-basic.tsx"
        >
          <PlaylistCardBasicExample />
        </Example>
      </Section>

      {/* ══ COVER PLAY BUTTON ══ */}
      <Section id="cover-play-button" title="Cover Play Button">
        <Example
          title="Standalone — click to toggle playing"
          doc="cover-play-button"
          align="center"
          code={coverPlayButtonBasicExampleSrc}
          codePath="src/ds-examples/cover-play-button-basic.tsx"
        >
          <CoverPlayButtonBasicExample />
        </Example>
        <Example
          title="PlayingWave — the animation on its own"
          doc="cover-play-button"
          align="center"
          code={coverPlayButtonWaveExampleSrc}
          codePath="src/ds-examples/cover-play-button-wave.tsx"
        >
          <CoverPlayButtonWaveExample />
        </Example>
      </Section>

      <Section id="song-list-item" title="Song List Item">
        {/* The row has TWO truths and this section shows both, in this order.

            First frame — the ordinary list row, on the page's own window
            ladder with the chrome drawn. This is what five of the row's eight
            render sites are (album detail, playlist detail, library songs,
            and both plain demo frames): the row fills the column, and the
            WINDOW decides the column. The frame earns its place — a 320px
            window leaves a 296px column, already under the 300 and 380
            bounds, so the duration and the year drop here in situ rather than
            in an abstract box.

            The section used to open on the row chips alone, which read as a
            claim the row never stops measuring itself. It does: in a plain
            list at an undisturbed window, nothing the row measures is news. */}
        <Example
          title="In a page column — the ordinary list row"
          doc="song-list-item"
          defaultWidth="320"
          align="stretch"
          code={songListItemBasicExampleSrc}
          codePath="src/ds-examples/song-list-item-basic.tsx"
        >
          <SongListItemBasicExample />
        </Example>

        {/* Second frame — the window ladder again, and deliberately NOT the
            row chips this frame used to carry.

            `trackNumber` mode passes no `artist`, `album`, `year` or `badge`,
            and all three steps are gated on those (the duration's condition
            included). So this variant sheds nothing at any width: on the row
            chips its four frames were four identical pictures, and they
            capped the row at 395px while the album page hands it 781 on a
            1069px laptop and 1632 at 1920. A ladder that cannot reach the
            width the thing actually has, to demonstrate a change that never
            happens, was worse than no chips.

            On the window ladder the same claim is legible instead: step
            across it and the row does not move. That is the behaviour, and
            these are the widths album detail really gets — 296 on a phone up
            to 1632 wide. (The docked editor can still take the column to
            288; nothing sheds there either, for the same reason.) */}
        <Example
          title="Track-number rows — album detail: no meta line, nothing to shed"
          doc="song-list-item"
          defaultWidth="1069"
          align="stretch"
          code={songListItemTrackNumberExampleSrc}
          codePath="src/ds-examples/song-list-item-track-number.tsx"
        >
          <SongListItemTrackNumberExample />
        </Example>
        {/* Third frame — the exception, and last on purpose: the two frames
            above are the ordinary case (a column, decided by the window) and
            this one is the case that column cannot describe.

            Same cover rows as the FIRST frame, measured the other way — which
            is why neither of those two can be titled by its variant. Both are
            cover rows; a title saying so would name the half they share
            instead of the half that differs. The lead phrase carries the
            measure, the dash says where in the app that measure happens.

            The row's own chips are needed because a window frame cannot reach
            these numbers at all: the default ladder starts at a 304px column,
            and it cannot narrow the column BELOW what the window leaves —
            which is exactly what a SongRail cell and the docked editor do. */}
        <Example
          title="In its own box — a rail cell, or beside the docked editor"
          doc="song-list-item"
          defaultWidth="380"
          align="stretch"
          widthLabel="row"
          widths={ROW_STEPS.map(s => ({
            label: String(s.px),
            px: s.framePx,
            /* The chip's own number goes in the tooltip, not `framePx`: the
               frame is a little wider on purpose (the row's padding, plus a
               pixel to land inside the bound), and 395 beside a chip marked
               380 would be one more unexplained number. */
            note: `${s.px}px row — ${s.note}`,
          }))}
          /* No stage padding here, and that is not cosmetic: the chips name
             the ROW's width, and the stage's usual `p-6` would take 48px off
             it — a 380 chip would hand the row 332 and the steps would fire
             one chip early. The row carries its own `pl-2 pr-2`, so flush is
             what it looks like in a real list anyway. */
          stageClassName="p-0"
          code={songListItemBasicExampleSrc}
          codePath="src/ds-examples/song-list-item-basic.tsx"
        >
          <SongListItemBasicExample />
        </Example>

      </Section>

      {/* ══ MEDIA LIST ITEM ══ */}
      <Section id="media-list-item" title="Media List Item">
        <Example
          title="Mixed rows — album · playlist · song · artist · label"
          doc="media-list-item"
          defaultWidth="375"
          align="stretch"
          code={mediaListItemBasicExampleSrc}
          codePath="src/ds-examples/media-list-item-basic.tsx"
        >
          <MediaListItemBasicExample />
        </Example>
      </Section>

      {/* ══ SEARCH ══ */}
      <Section id="search" title="Search">
        {/* Chips start at the chrome gate (608), and the missing phone widths
            are the point rather than an omission.

            Below 608 the app's search is a DIFFERENT COMPOSITION, not this
            one narrowed: `MobileAppHeader` takes over the query field and the
            scope switcher, and `SearchResultsView` renders only the pill tabs
            and the results — half a screen, by design (see its comment at the
            heading row). So a phone chip here could not show the mobile
            pattern even in principle; the other half is a different file.

            A phone frame is not merely missing here, it is not BUILDABLE.
            The three composition gates now read `useFooterNav()`, which a
            chip can drive — but this view's phone APPEARANCE lives in `sm:`
            media queries scattered through it (`sm:p-5`, `sm:text-xlarge`,
            `sm:size-28`, and the Top result's play button, which is
            `sm:opacity-0` + hover). Those read the real browser window, and
            nothing a frame does can move them. A phone chip therefore renders
            desktop padding, desktop type and a play button that only appears
            on hover — a screen the app never produces at any width, which is
            the failure mode `responsive.md` records for `PlayerOverlay`.

            Tried and removed, rather than untried: a frame that composed the
            header row by hand looked plausible and was wrong in exactly those
            three ways. The mobile flow is verified on the running app at 375
            (`/?page=Explore&q=…`), not in this page. */}
        <Example
          title="Results — live, for “coltrane” (above the mobile gate)"
          doc="search"
          defaultWidth="1069"
          align="stretch"
          widths={DESKTOP_WIDTHS}
          code={searchBasicExampleSrc}
          codePath="src/ds-examples/search-basic.tsx"
        >
          <SearchBasicExample />
        </Example>

        <Example
          title="Panel — suggestions while typing"
          doc="search"
          align="center"
          code={searchPanelExampleSrc}
          codePath="src/ds-examples/search-panel.tsx"
        >
          <SearchPanelExample />
        </Example>
      </Section>

      {/* ══ CARD RAIL ══ */}
      <Section id="card-rail" title="Card Rail">
        <Example
          title="Row mode — peek + snap"
          doc="card-rail"
          defaultWidth="375"
          align="stretch"
          code={cardRailRowSrc}
          codePath="src/ds-examples/card-rail-row.tsx"
        >
          <CardRailRowExample />
        </Example>
        <Example
          title="Grid mode (`mobileGrid`) — two rows, column-major"
          doc="card-rail"
          defaultWidth="375"
          align="stretch"
          code={cardRailGridSrc}
          codePath="src/ds-examples/card-rail-grid.tsx"
        >
          <CardRailGridExample />
        </Example>
      </Section>

      {/* ══ SONG RAIL ══ */}
      <Section id="song-rail" title="Song Rail">
        <Example
          title="Top Songs — columns of three, sideways"
          doc="song-rail"
          defaultWidth="375"
          align="stretch"
          code={songRailBasicExampleSrc}
          codePath="src/ds-examples/song-rail-basic.tsx"
        >
          <SongRailBasicExample />
        </Example>
      </Section>

      {/* ══ PRODUCT CARD ══ */}
      <Section id="product-card" title="Product Card">
        <Example
          title="Shop grid — four tiles"
          doc="product-card"
          defaultWidth="375"
          align="stretch"
          code={productCardBasicExampleSrc}
          codePath="src/ds-examples/product-card-basic.tsx"
        >
          <ProductCardBasicExample />
        </Example>
        <Example
          title="Row — a single product on an album page"
          doc="product-card"
          align="stretch"
          code={productCardRowExampleSrc}
          codePath="src/ds-examples/product-card-row.tsx"
        >
          <ProductCardRowExample />
        </Example>
      </Section>

      {/* ══ RELEASE SHOP ══ */}
      <Section id="release-shop" title="Release Shop">
        <Example
          title="One product, long description"
          doc="release-shop"
          align="stretch"
          code={releaseShopBasicExampleSrc}
          codePath="src/ds-examples/release-shop-basic.tsx"
        >
          <ReleaseShopBasicExample />
        </Example>
        <Example
          title="From one product to five"
          doc="release-shop"
          align="stretch"
          code={releaseShopManyExampleSrc}
          codePath="src/ds-examples/release-shop-many.tsx"
        >
          <ReleaseShopManyExample />
        </Example>
      </Section>

      {/* ══ RELEASE CARD ══ */}
      <Section id="release-card" title="Release Card">
        <Example
          title="My Music below 640"
          doc="release-card"
          /* Only the windows that show the card. From 640 up My Music is a
             table, so a wider chip would show a rendering the app never
             produces. */
          widths={WINDOW_WIDTHS.filter(w => Number(w.label) < PRESENTATION_FROM)}
          defaultWidth="375"
          align="stretch"
          code={releaseCardBasicExampleSrc}
          codePath="src/ds-examples/release-card-basic.tsx"
        >
          <ReleaseCardBasicExample />
        </Example>
      </Section>

      {/* ══ CHECKOUT CARD ══ */}
      <Section id="checkout-card" title="Checkout Card">
        <Example
          title="Purchases hub — three shops · payment failed"
          doc="checkout-card"
          align="stretch"
          code={checkoutCardBasicExampleSrc}
          codePath="src/ds-examples/checkout-card-basic.tsx"
        >
          <CheckoutCardBasicExample />
        </Example>
      </Section>

      {/* ══ MEDIA HEADER ══ */}
      {/*
        Shared header for any media detail surface (album, playlist,
        owned variants of both). Cover on the left + title / meta /
        action row on the right. Four variants: `album`, `my-album`,
        `playlist`, `my-playlist`. `hasBuyingOption` toggles the
        "Buy" CTA above the Play / Shuffle row. Back
        navigation lives at the PAGE level, not in this component.
      */}
      <Section id="media-header" title="Media Header">
        {/* The header measures the COLUMN — stacked below 560, horizontal
            from 560, the full action cluster from 780 — so the window chips
            are its ladder, and the frame has to stretch it to the column. */}
        <div className="flex flex-col gap-12">
          <Example
            title="Album — with buying option"
            doc="media-header"
            align="stretch"
            code={mediaHeaderBasicExampleSrc}
            codePath="src/ds-examples/media-header-basic.tsx"
          >
            <MediaHeaderBasicExample />
          </Example>
          <Example
            title="Album — purchased, download tier"
            doc="media-header"
            align="stretch"
            code={mediaHeaderPurchasedExampleSrc}
            codePath="src/ds-examples/media-header-purchased.tsx"
          >
            <MediaHeaderPurchasedExample />
          </Example>
          <Example
            title="My playlist — composite cover, visibility badge"
            doc="media-header"
            align="stretch"
            code={mediaHeaderPlaylistExampleSrc}
            codePath="src/ds-examples/media-header-playlist.tsx"
          >
            <MediaHeaderPlaylistExample />
          </Example>
          {/* BOTH halves, on the full ladder. The back chevron and the "…"
              beside the cover belong to `DetailHeader` inside
              `MobileAppHeader`, not to this component — the page reaches them
              through `usePublishDetailHeader`, not through a prop. Rendering
              `MediaHeader` alone left two empty corners, which is a screen the
              app never produces.

              The frame gates the chrome on `useFooterNav()` exactly as the app
              does, so the ladder can stay complete: below 608 you get the
              pair, from 608 up the chrome is gone and the header carries its
              own actions. Restricting this to phone chips would have hidden
              the width where that hand-off happens. */}
          <Example
            title="With its chrome — the corners belong to a second component"
            doc="media-header"
            defaultWidth="375"
            align="stretch"
            code={mediaHeaderMobileExampleSrc}
            codePath="src/ds-examples/media-header-mobile.tsx"
          >
            <MediaHeaderMobileExample />
          </Example>
        </div>
      </Section>

      {/* ══ ARTIST HEADER ══ */}
      <Section id="artist-header" title="Artist Header">
        {/* Full-bleed: the hero fills the column, reads the window for its
            height cap, and hides Share + Save below the 608 chrome gate —
            inside the frame the chip is that window. */}
        <Example
          doc="artist-header"
          align="stretch"
          /* Flush, no gutter. The artist hero is one of the few surfaces that
             runs edge to edge under the page padding — the cover art IS the
             page's top edge — so drawing the hatched gutter beside it would
             show an inset the app never applies. `bleed` is the same prop the
             sheets use for the same reason. */
          bleed={() => true}
          code={artistHeaderBasicExampleSrc}
          codePath="src/ds-examples/artist-header-basic.tsx"
        >
          <ArtistHeaderBasicExample />
        </Example>
      </Section>

      {/* ══ MOBILE HEADER ══ */}
      <Section id="mobile-header" title="Mobile Header">
        {/* Chrome, not column: below the 608 gate the header spans the
            window edge to edge, so the frame draws no gutters or tab bar
            there. From 608 up the app shows the Topbar instead. */}
        <div className="flex flex-col gap-12">
          <Example
            title="Library — title row · actions · pill tabs"
            doc="mobile-header"
            /* Phone widths only — see PHONE_WIDTHS. */
            widths={PHONE_WIDTHS}
            defaultWidth="375"
            align="stretch"
            bleed={w => w < 608}
            code={mobileHeaderBasicExampleSrc}
            codePath="src/ds-examples/mobile-header-basic.tsx"
          >
            <MobileHeaderBasicExample />
          </Example>
          <Example
            title="Explore — title · avatar · search field"
            doc="mobile-header"
            widths={PHONE_WIDTHS}
            defaultWidth="375"
            align="stretch"
            bleed={w => w < 608}
            code={mobileHeaderExploreExampleSrc}
            codePath="src/ds-examples/mobile-header-explore.tsx"
          >
            <MobileHeaderExploreExample />
          </Example>
        </div>
      </Section>

      {/* ══ FOOTER NAV ══ */}
      <Section id="footer-nav" title="Footer Nav">
        {/* Chrome, not column: below the 608 gate the bar spans the window
            edge to edge over the tab-bar slot, so the frame draws no gutters
            or schematic tab bar there. From 608 up the app shows the icon
            rail instead. */}
        <Example
          doc="footer-nav"
          /* Phone widths only: above 608 this component is not rendered at
             all — the icon rail replaces it — so a 1920 chip would show a
             tab bar stretched across a desktop box, a rendering the app never
             produces. */
          widths={PHONE_WIDTHS}
          defaultWidth="375"
          align="stretch"
          bleed={w => w < 608}
          code={footerNavBasicExampleSrc}
          codePath="src/ds-examples/footer-nav-basic.tsx"
        >
          <FooterNavBasicExample />
        </Example>
      </Section>

      {/* ══ PAGE SECTION ══ */}
      {/*
        Page-section primitive shared by the buyer-side purchase detail and
        the seller-side order detail. Heading sits OUT of the box so boxed
        and unboxed sections share the same hierarchy; vertical rhythm
        carries separation between adjacent flat sections.
      */}
      <Section id="page-section" title="Page Section">
        <Example
          doc="page-section"
          align="stretch"
          code={pageSectionBasicExampleSrc}
          codePath="src/ds-examples/page-section-basic.tsx"
        >
          <PageSectionBasicExample />
        </Example>
      </Section>

      {/* ══ ITEMS ══ */}
      {/*
        Shared product-list + money-breakdown card. Same component drives
        both the buyer purchase-detail page (format/type subtitle, no SKU,
        no tax) and the seller order-detail page (variant + SKU, discount,
        labelled tax). Each line collapses to a single price at qty=1 and
        expands to muted "unit × qty" + line total at qty>1.
      */}
      <Section id="items" title="Items">
        <div className="flex flex-col gap-12">
          <Example
            title="Seller — variant · SKU · discount · labelled tax"
            doc="items"
            align="stretch"
            code={itemsBasicExampleSrc}
            codePath="src/ds-examples/items-basic.tsx"
          >
            <ItemsBasicExample />
          </Example>
          <Example
            title="Buyer — type only · free shipping · no tax row"
            doc="items"
            align="stretch"
            code={itemsBuyerExampleSrc}
            codePath="src/ds-examples/items-buyer.tsx"
          >
            <ItemsBuyerExample />
          </Example>
        </div>
      </Section>

      {/* ══ ALERTS ══ */}
      <Section id="alerts" title="Alerts">
        <Example
          title="Default · destructive · with an action"
          doc="alerts"
          align="stretch"
          code={alertsBasicExampleSrc}
          codePath="src/ds-examples/alerts-basic.tsx"
        >
          <AlertsBasicExample />
        </Example>
      </Section>

      {/* ══ ALERT DIALOG ══ */}
      <Section id="alertdialog" title="AlertDialog">
        {/* The real AlertDialog behind two triggers — a destructive confirm
            and a reversible one. No static preview export exists; the old
            static frame was a DialogPreview look-alike with Dialog chrome.
            Below the presentation gate it opens as a bottom sheet, so the
            frame draws no gutters there. */}
        <Example
          title="Confirm — destructive · non-destructive"
          doc="alertdialog"
          align="center"
          code={alertDialogBasicExampleSrc}
          codePath="src/ds-examples/alertdialog-basic.tsx"
          bleed={w => w < 640}
        >
          <AlertDialogBasicExample />
        </Example>
      </Section>

      {/* ══ DIALOGS ══ */}
      <Section id="dialog" title="Dialog">
        {/* Static preview and live trigger of the SAME dialog. Below the
            presentation gate a dialog IS a bottom sheet — window wide, over
            the tab bar — so both frames draw no gutters there; the preview
            takes the sheet shape (DialogPreview reads the chip). */}
        <Example
          title="Form — choice list"
          doc="dialog"
          align="center"
          code={dialogFormSrc}
          codePath="src/ds-examples/dialog-form.tsx"
          bleed={w => w < 640}
        >
          <DialogFormExample />
        </Example>
        <Example
          title="Live — open the real Dialog"
          doc="dialog"
          align="center"
          code={dialogBasicExampleSrc}
          codePath="src/ds-examples/dialog-basic.tsx"
          bleed={w => w < 640}
          className="mt-8"
        >
          <DialogBasicExample />
        </Example>
      </Section>

      {/* ══ PURCHASE ALBUM DIALOG ══ */}
      <Section id="purchase-album-dialog" title="Purchase Album Dialog">
        <Example
          title="Summary step — static preview"
          doc="purchase-album-dialog"
          align="center"
          code={purchaseAlbumDialogBasicExampleSrc}
          codePath="src/ds-examples/purchase-album-dialog-basic.tsx"
          bleed={w => w < 640}
        >
          <PurchaseAlbumDialogBasicExample />
        </Example>
        <Example
          title="Live — processing and success steps"
          doc="purchase-album-dialog"
          align="center"
          code={purchaseAlbumDialogLiveExampleSrc}
          codePath="src/ds-examples/purchase-album-dialog-live.tsx"
          bleed={w => w < 640}
          className="mt-8"
        >
          <PurchaseAlbumDialogLiveExample />
        </Example>
      </Section>

      {/* ══ PAYWALL ══ */}
      <Section id="paywall" title="Paywall">
        {/* The prompt measures its OWN box (two-column from 760px of dialog
            width), so the window chips show both layouts: 1069 splits, 768
            stacks. Below the presentation gate every dialog is a sheet — no
            gutters drawn there. */}
        <Example
          title="Prompt — the paywall"
          doc="paywall"
          align="center"
          code={paywallBasicExampleSrc}
          codePath="src/ds-examples/paywall-basic.tsx"
          bleed={w => w < 640}
        >
          <PaywallBasicExample />
        </Example>
        <Example
          title="Checkout — paid"
          doc="paywall"
          align="stretch"
          code={paywallCheckoutExampleSrc}
          codePath="src/ds-examples/paywall-checkout.tsx"
          bleed={w => w < 640}
          className="mt-8"
        >
          <PaywallCheckoutExample />
        </Example>
        {/* Its own frame. The two variants are alternative steps a person
            never sees together, and side by side in one frame the width was
            changing the demo's two-column wrapper rather than the dialog. */}
        <Example
          title="Checkout — free month"
          doc="paywall"
          align="stretch"
          code={paywallCheckoutFreeExampleSrc}
          codePath="src/ds-examples/paywall-checkout-free.tsx"
          bleed={w => w < 640}
          className="mt-8"
        >
          <PaywallCheckoutFreeExample />
        </Example>
        <Example
          title="Live — prompt → checkout hand-off"
          doc="paywall"
          align="center"
          code={paywallLiveExampleSrc}
          codePath="src/ds-examples/paywall-live.tsx"
          bleed={w => w < 640}
          className="mt-8"
        >
          <PaywallLiveExample />
        </Example>
      </Section>

      {/* ══ LOGIN ══ */}
      <Section id="login" title="Login">
        <Example
          title="Static preview"
          doc="login"
          align="center"
          code={loginBasicExampleSrc}
          codePath="src/ds-examples/login-basic.tsx"
          bleed={w => w < 640}
        >
          <LoginBasicExample />
        </Example>
        <Example
          title="Live — open the real dialog"
          doc="login"
          align="center"
          code={loginLiveExampleSrc}
          codePath="src/ds-examples/login-live.tsx"
          bleed={w => w < 640}
          className="mt-8"
        >
          <LoginLiveExample />
        </Example>
      </Section>

      {/* ══ CREDITS DIALOG ══ */}
      <Section id="credits-dialog" title="Credits Dialog">
        <Example
          title="An album"
          doc="credits-dialog"
          align="center"
          code={creditsDialogBExampleSrc}
          codePath="src/ds-examples/credits-dialog-b.tsx"
          bleed={w => w < 640}
        >
          <CreditsDialogBExample />
        </Example>
        <Example
          title="A song, with and without the cover"
          doc="credits-dialog"
          align="center"
          code={creditsDialogBSongExampleSrc}
          codePath="src/ds-examples/credits-dialog-b-song.tsx"
          bleed={w => w < 640}
          className="mt-8"
        >
          <CreditsDialogBSongExample />
        </Example>
        <Example
          title="Live — useCredits().open(key), as the app opens it (?credits=draft for the draft)"
          doc="credits-dialog"
          align="center"
          code={creditsDialogLiveExampleSrc}
          codePath="src/ds-examples/credits-dialog-live.tsx"
          bleed={w => w < 640}
          className="mt-8"
        >
          <CreditsDialogLiveExample />
        </Example>
        <Example
          title="Draft — an album"
          doc="credits-dialog"
          align="center"
          code={creditsDialogBasicExampleSrc}
          codePath="src/ds-examples/credits-dialog-basic.tsx"
          bleed={w => w < 640}
          className="mt-8"
        >
          <CreditsDialogBasicExample />
        </Example>
        <Example
          title="Draft — a song, track by track"
          doc="credits-dialog"
          align="center"
          code={creditsDialogASongExampleSrc}
          codePath="src/ds-examples/credits-dialog-a-song.tsx"
          bleed={w => w < 640}
          className="mt-8"
        >
          <CreditsDialogASongExample />
        </Example>
      </Section>

      {/* ══ DRAWER (Sheet) ══ */}
      <Section id="drawer" title="Drawer">
        <Example
          title="One trigger per edge"
          doc="drawer"
          align="center"
          code={drawerBasicExampleSrc}
          codePath="src/ds-examples/drawer-basic.tsx"
          bleed={w => w < 640}
        >
          <DrawerBasicExample />
        </Example>
      </Section>

      {/* ══ TOAST ══ */}
      <Section id="toast" title="Toast">
        {/* Below the presentation gate the toast is a bottom bar spanning the
            window, so the frames draw no gutters there. */}
        <Example
          title="One toast, where the viewport puts it"
          doc="toast"
          align="stretch"
          /* The demo owns its spacing, because the offsets are the real
             viewport's — `right-4 top-4` on desktop, `inset-x-3` at the
             bottom on a phone. Stage padding on top of that would put the
             toast at a distance from the corner that the app never uses. */
          stageClassName="p-0"
          code={toastBasicExampleSrc}
          codePath="src/ds-examples/toast-basic.tsx"
          bleed={w => w < 640}
        >
          <ToastBasicExample />
        </Example>

        {/* The other types as a plain catalogue, OUTSIDE the frame. Six toasts
            never appear at once, so putting all six in the frame made it a
            poster: the two-column grid was the demo's own layout, and at a
            narrow chip what changed was the column count rather than the
            toast. Here a grid is honest, because a catalogue is what it is. */}
        <p className="mt-6 mb-3 text-base text-muted-foreground max-w-2xl">
          <span className="text-foreground font-medium">The other types.</span> Same shell, same
          layout — only the icon and its colour change, and{" "}
          <code className="text-xsmall font-normal font-mono px-1 rounded-sm bg-muted">loading</code>{" "}
          swaps the icon for a spinner.
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 mb-2">
          <ToastPreview title="Blue Afternoon added to playlist" />
          <ToastPreview type="error" title="Upload failed" description="File format not supported. Please upload an MP3 or WAV file." />
          <ToastPreview type="warning" title="Heads up" description="Your storage is almost full. Upgrade your plan to continue uploading." />
          <ToastPreview type="info" title="New release alert" description="River Lotus just dropped a new album." />
          <ToastPreview type="loading" title="Processing track…" description="Blue Afternoon is being transcoded. This may take a minute." />
        </div>
        <Example
          title="Live — fire the real toast"
          doc="toast"
          align="center"
          code={toastLiveExampleSrc}
          codePath="src/ds-examples/toast-live.tsx"
          bleed={w => w < 640}
          className="mt-8"
        >
          <ToastLiveExample />
        </Example>
      </Section>

      {/* ══ SKELETON ══ */}
      <Section id="skeleton" title="Skeleton">
        <Example
          title="Text · avatar · cover"
          doc="skeleton"
          align="center"
          code={skeletonBasicExampleSrc}
          codePath="src/ds-examples/skeleton-basic.tsx"
        >
          <SkeletonBasicExample />
        </Example>
      </Section>

      {/* ══ POPOVER ══ */}
      <Section id="popover" title="Popover">
        <Example
          title="Info card · side panel"
          doc="popover"
          align="center"
          code={popoverBasicExampleSrc}
          codePath="src/ds-examples/popover-basic.tsx"
        >
          <PopoverBasicExample />
        </Example>
      </Section>

      {/* ══ TABLE ══ */}
      <Section id="file-field" title="File Field">
        <Example
          title="Empty · holding a file · the smaller steps"
          doc="file-field"
          align="center"
          code={fileFieldBasicExampleSrc}
          codePath="src/ds-examples/file-field-basic.tsx"
        >
          <FileFieldBasicExample />
        </Example>
      </Section>

      <Section id="sort-header" title="Sort Header">
        <Example
          title="Sorted · reversed · the hint on hover"
          doc="sort-header"
          align="stretch"
          code={sortHeaderBasicExampleSrc}
          codePath="src/ds-examples/sort-header-basic.tsx"
        >
          <SortHeaderBasicExample />
        </Example>
      </Section>

      <Section id="table" title="Table">
        <Example
          title="Releases with totals"
          doc="table"
          align="stretch"
          code={tableBasicExampleSrc}
          codePath="src/ds-examples/table-basic.tsx"
        >
          <TableBasicExample />
        </Example>
      </Section>

      {/* ══ LIST TABLE ══ */}
      <Section id="list-table" title="List Table">
        <Example
          title="Discography — sortable, sticky, playing"
          doc="list-table"
          align="stretch"
          code={listTableBasicExampleSrc}
          codePath="src/ds-examples/list-table-basic.tsx"
        >
          <ListTableBasicExample />
        </Example>
      </Section>

      {/* ══ BULK ACTION BAR ══ */}
      <Section id="bulk-action-bar" title="Bulk Action Bar">
        {/* The frames show `BulkActionBarContent` — the pill the live bar
            renders — because the live `BulkActionBar` portals to the page's
            `#app-content`, out of any frame. The chip is the window inside
            the frame, so at 320 / 375 the pill wraps as on a phone; the
            `useFooterNav` (608) lift is a live-bar concern and is documented,
            not drawn. */}
        <Example
          title="Studio › Music — two actions"
          doc="bulk-action-bar"
          align="stretch"
          code={bulkActionBarBasicExampleSrc}
          codePath="src/ds-examples/bulk-action-bar-basic.tsx"
        >
          <BulkActionBarBasicExample />
        </Example>
        <Example
          title="Orders — icons and inline counts"
          doc="bulk-action-bar"
          align="stretch"
          className="mt-6"
          code={bulkActionBarCountsExampleSrc}
          codePath="src/ds-examples/bulk-action-bar-counts.tsx"
        >
          <BulkActionBarCountsExample />
        </Example>
      </Section>

      {/* ══ PAGINATION ══ */}
      <Section id="pagination" title="Pagination">
        <Example
          title="Previous · 1 2 3 … 8 · Next"
          doc="pagination"
          align="center"
          code={paginationBasicExampleSrc}
          codePath="src/ds-examples/pagination-basic.tsx"
        >
          <PaginationBasicExample />
        </Example>
      </Section>

      {/* ══ COMMAND ══ */}
      <Section id="command" title="Command">
        <Example
          title="Inline — always open"
          doc="command"
          align="center"
          code={commandBasicExampleSrc}
          codePath="src/ds-examples/command-basic.tsx"
        >
          <CommandBasicExample />
        </Example>
        {/* The palette is a `Dialog`, so below 640 it opens as a bottom sheet
            — portaled to the real window, like every dialog trigger. What sits
            in the frame is the trigger, so the frame keeps its chrome rather
            than bleeding. */}
        <Example
          title="Dialog — ⌘K"
          doc="command"
          align="center"
          className="mt-6"
          code={commandDialogExampleSrc}
          codePath="src/ds-examples/command-dialog.tsx"
        >
          <CommandDialogExample />
        </Example>
      </Section>

      {/* ══ OTP INPUT ══ */}
      <Section id="otp-input" title="OTP Input">
        <Example
          title="Six digits, two groups"
          doc="otp-input"
          align="center"
          code={otpInputBasicExampleSrc}
          codePath="src/ds-examples/otp-input-basic.tsx"
        >
          <OtpInputBasicExample />
        </Example>
      </Section>

      {/* ══ FORM ══ */}
      <Section id="form" title="Form">
        <Example
          title="Zod-validated — submit empty"
          doc="form"
          align="center"
          code={formBasicExampleSrc}
          codePath="src/ds-examples/form-basic.tsx"
        >
          <FormBasicExample />
        </Example>
      </Section>

      {/* ══ PLAYER BAR ══ */}
      <Section id="player-bar" title="Player Bar">
        {/* Window chips, like everything else. The bar has exactly ONE
            placement — `AppPlayer` — and its width follows from the window
            with no ambiguity: `inset-x-3` below 608 (window − 24, which is
            the phone gutter twice over), `px-page` inside `main` above it,
            which is the content column. So a window chip hands the bar the
            width it really has, and its own steps (640 · 688 · 800) are
            crossed along the way: 608 leaves it 508 and still compact, 768
            leaves 668, 1440 leaves 1152 and the timestamps appear.

            It briefly had a private `bar` scale. That was drift: a component
            earns its own chips only when a window does not determine its
            width — one placement is not that case. */}
        <Example
          doc="player-bar"
          align="stretch"
          stageClassName="p-0"
          code={playerBarBasicExampleSrc}
          codePath="src/ds-examples/player-bar-basic.tsx"
        >
          <PlayerBarBasicExample />
        </Example>
      </Section>

      {/* ══ PLAYER OVERLAY (mobile full-screen "Now listening") ══ */}
      <Section id="player-overlay" title="Player Overlay">
        {/* Window chips, and only the ones where the overlay exists: it is
            mounted `absolute inset-0` of `<main>` in the `footerNav` branch,
            so it is exactly as wide as the window and only below 608. Above
            that there is nothing to show, which is why the ladder stops —
            a subset of the one ladder, not a scale of its own.

            Its single box step is at 380 (the lyric size), and the window
            chips straddle it: 320 and 375 below, 584 above. Height follows at
            a phone's proportions, because the cover, waveform and transport
            are sized from the height the overlay is given. */}
        <Example
          doc="player-overlay"
          align="stretch"
          defaultWidth="375"
          bleed={() => true}
          widths={WINDOW_WIDTHS.filter(w => Number(w.label) < FOOTER_NAV_BELOW)}
          code={playerOverlayBasicExampleSrc}
          codePath="src/ds-examples/player-overlay-basic.tsx"
        >
          <PlayerOverlayBasicExample />
        </Example>
      </Section>

    </div>
    </div>
  )
}

// ─── Root page — unified app shell ────────────────────────────────────────────
// Placeholder for the prototype's Explore tab. The previous Explore
// page doubled as the design-system kitchen sink, which has now
// moved to its own `/design-system` route. The product's real
// Explore (discover music) will replace this stub.
function ExplorePlaceholder() {
  return (
    <div className="max-w-[1480px] min-[1920px]:max-w-[1716px] mx-auto px-page py-20">
      {/* Mobile header already shows "Explore" (with the search field). */}
      <h1 className="hidden sm:block text-2xlarge font-medium tracking-tight mb-3">Explore</h1>
      <p className="text-small text-muted-foreground max-w-xl mb-6">
        The discover-music surface lives here. Coming soon.
      </p>
      <p className="text-small text-muted-foreground max-w-xl">
        Looking for the design system?{" "}
        <a href="/design-system" className="text-foreground underline underline-offset-[3px] [text-decoration-thickness:1px]">
          It moved to <code className="text-xsmall font-normal font-mono px-1 mx-0.5 rounded-sm bg-muted">/design-system</code>
        </a>
        .
      </p>
    </div>
  )
}

// Media-detail pages → where "back" goes when there is nothing to go back
// to, i.e. the page was opened directly. Having a key here is also what makes
// a page a detail page. Normally back retraces the actual path: see
// `backStack`.
const DETAIL_BACK: Record<string, string> = {
  Album:    "Albums",
  Playlist: "Playlists",
  Artist:   "Home",
  // Artist › Top Songs › "Show all" — back returns to the artist, whose
  // slug is still in the URL (`navigate` only swaps `page`).
  ArtistSongs: "Artist",
  // A rail's full list; opened directly, there is no rail to go back to.
  RailList: "Home",
}

// Pages where the persistent player makes sense — the music "listening"
// surfaces. Studio (seller tools), Settings, Wallet, Shop and Purchases
// are intentionally excluded; playback isn't their context.
const LISTENING_PAGES = new Set<string>([
  "Home", "Explore",
  "Library", "Albums", "Artists", "Playlists", "Songs",
  "Album", "Playlist", "Artist", "ArtistSongs", "RailList",
])

export default function Home() {
  // ── URL-backed navigation ──────────────────────────────────────────────
  // Top-level page lives in the `?page=<View>` query param so links are
  // shareable and survive reload. Anchor `#<section-id>` on the Explore
  // page still works as expected (e.g. `?page=Explore#player-bar`).
  const [params, setParams] = useSearchParams()
  const activeNav = params.get("page") ?? "Home"
  const searchQuery = params.get("q") ?? ""
  // In the design-system shell's frame. Read once: a navigation may drop it.
  const [embedded] = useState(() => params.get("embed") === "1")
  // The way back from the design-system shell: see `app-place`.
  useEffect(() => {
    if (activeNav !== "DesignSystem") rememberAppPlace(params)
  }, [activeNav, params])
  // Publishes the on-screen keyboard height as `--kb` so bottom sheets and
  // toasts sit above it instead of behind it (iOS doesn't resize the layout
  // viewport for the keyboard).
  useKeyboardInset()

  // Nav-driven loading state for the top progress bar.
  // Flips true on every activeNav change and back to false after a
  // short hold. The hold needs to exceed the bar's 200ms show-after
  // threshold so the bar actually appears — without it the bar
  // correctly stays hidden because navigation in this prototype is
  // synchronous (<10ms). When real data fetching lands later, swap
  // this fixed timeout for the actual `isFetching` flag.
  const [navLoading, setNavLoading] = useState(false)
  useEffect(() => {
    setNavLoading(true)
    const id = setTimeout(() => setNavLoading(false), 600)
    return () => clearTimeout(id)
  }, [activeNav])

  function navigate(view: string) {
    // `replace: true` keeps the back button feeling like an app-shell nav
    // rather than stacking a history entry for every sidebar click.
    setParams(prev => {
      const next = new URLSearchParams(prev)
      if (view === "Home") next.delete("page")
      else next.set("page", view)
      return next
    }, { replace: true })
  }

  /* The back chevron retraces the path that got you here. It used to be a
     fixed map, Album → Albums and Artist → Home, which was only true while a
     detail page could only be reached from its list: album → "All albums" →
     artist came back to Home, and a record opened from a discography came
     back to the library.

     An in-app stack, because every navigation here is `replace: true` and the
     browser's history holds nothing to go back through. A push happens when
     the page or the media key changes, so a tab or filter written to the URL
     is not a step. A sidebar or tab-bar destination starts a new trail. */
  // `state` too: a private release's preview is allowed by it, and coming back
  // without it would land on "not available".
  const { state: locationState } = useLocation()
  const backStack = useRef<{ search: string; scrollTop: number; state: unknown }[]>([])
  const lastState = useRef<unknown>(locationState)
  const lastSearch = useRef(params.toString())
  const lastScrollTop = useRef(0)
  const popping = useRef(false)
  const pendingScrollTop = useRef<number | null>(null)
  useEffect(() => {
    const identity = (p: URLSearchParams) => ["page", "album", "playlist", "artist", "list"].map(k => p.get(k) ?? "").join("|")
    const previous = lastSearch.current
    const previousState = lastState.current
    lastState.current = locationState
    lastSearch.current = params.toString()
    if (identity(new URLSearchParams(previous)) === identity(params)) return
    if (popping.current) { popping.current = false; return }
    if (DETAIL_BACK[params.get("page") ?? "Home"] || params.has("from")) backStack.current.push({ search: previous, scrollTop: lastScrollTop.current, state: previousState })
    else backStack.current = []
  }, [params])
  function goBack() {
    const entry = backStack.current.pop()
    if (!entry) {
      if (DETAIL_BACK[activeNav]) navigate(DETAIL_BACK[activeNav])
      else setParams(new URLSearchParams({ page: activeNav }), { replace: true })
      return
    }
    popping.current = true
    pendingScrollTop.current = entry.scrollTop
    setParams(new URLSearchParams(entry.search), { replace: true, state: entry.state })
  }

  // Sidebar auto-collapses at a window gate (1069) synced to the MediaHeader's
  // full-cluster tier (see `useSidebarAutoCollapsed`): below ~1069px the
  // expanded 208px sidebar would push the detail-page header out of its
  // richest layout, so we collapse it to reclaim that width. "Auto wins
  // on resize" — the effect only fires when the threshold is crossed, so
  // a manual toggle is respected until the next crossing.
  const autoCollapsed = useSidebarAutoCollapsed()
  const [collapsed, setCollapsed] = useState(false)
  useEffect(() => { setCollapsed(autoCollapsed) }, [autoCollapsed])
  // Below the chrome gate (608, useFooterNav) the sidebar is swapped for a bottom tab bar.
  const footerNav = useFooterNav()
  const [uploadOpen, setUploadOpen] = useState(false)
  const [uploadMinimized, setUploadMinimized] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const scrollRef = useRef<HTMLDivElement>(null)

  /* Studio: the top bar gets out of the way. It holds the catalogue search,
     which is for someone browsing music; in Studio you are working on your
     own label, and the bar is 54px of chrome above the table you came for.
     So it leaves on a scroll down and is back the moment the scroll turns
     up — a few pixels are enough, nobody should have to scroll to the top to
     find the search. The listening pages keep it fixed: there the search IS
     the next thing you want.

     `topbarHidden` drives two things: the bar slides up (transform), and
     `--topbar-shift` goes to -54px on the scroll area, which everything
     sticky under the bar adds to its `top` (the Shop tab strip, and through
     it the settings' save bar and section nav) — otherwise they would hang
     54px down with the page scrolling through the gap. */
  const inStudio = Object.keys(STUDIO_TABS).includes(activeNav)
  const [topbarHidden, setTopbarHidden] = useState(false)
  useEffect(() => { setTopbarHidden(false) }, [activeNav])
  const onShellScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const top = e.currentTarget.scrollTop
    const delta = top - lastScrollTop.current
    lastScrollTop.current = top
    if (!inStudio || footerNav) return
    // Near the top it is always there. Down needs a deliberate move (8px in
    // one event, so a trackpad's settling does not flicker it); up needs
    // almost none.
    if (top < 54) setTopbarHidden(false)
    else if (delta > 8) setTopbarHidden(true)
    else if (delta < -2) setTopbarHidden(false)
  }

  useEffect(() => {
    // Scroll-to-top on page change, but only when there's no hash — a hash
    // means the user explicitly requested a section anchor, and the browser
    // will handle that scroll itself.
    if (window.location.hash) return
    // Going back returns to where you were; the effect below handles it.
    if (pendingScrollTop.current !== null) return
    const id = setTimeout(() => {
      scrollRef.current?.scrollTo({ top: 0, behavior: "instant" })
    }, 0)
    return () => clearTimeout(id)
  }, [activeNav])

  useEffect(() => {
    const top = pendingScrollTop.current
    if (top === null) return
    pendingScrollTop.current = null
    // A timeout, not now: the page that just mounted resets its own scroll.
    const id = setTimeout(() => {
      scrollRef.current?.scrollTo({ top, behavior: "instant" })
    }, 0)
    return () => clearTimeout(id)
  }, [params])

  // Scroll anchors inside a scrollable container (scrollRef) don't fire
  // browser auto-scroll on load. Re-run the anchor scroll whenever the
  // page changes and a hash is present.
  useEffect(() => {
    const hash = window.location.hash.slice(1)
    if (!hash) return
    // Wait one frame so the target section is in the layout tree, then use
    // the same snappy ease-out tween as the quick-nav chips.
    requestAnimationFrame(() => scrollToSection(hash))
  }, [activeNav])

  // Design system runs in its own full-bleed layout (its own
  // sidebar, no product AppShell). Render it BEFORE the AppShell
  // wrapper so it isn't nested inside the product sidebar/topbar.
  // Wrapped in a keyed div so the DS↔prototype swap also gets the
  // pageFadeIn transition (otherwise that boundary would be a hard
  // visual cut — every other in-app nav fades, this one wouldn't).
  // Always wrap in the same shape (Fragment > TopProgressBar +
  // CartProvider), regardless of route — flipping between two
  // different top-level structures (`<>` vs `<CartProvider>`) on
  // the same activeNav change confuses React's reconciler and
  // produces a `removeChild` crash. By keeping the outer tree
  // stable, only the inner DS-or-AppShell node remounts.
  // CartProvider runs even on the DS route — harmless, it's just
  // a state holder.
  if (activeNav === "DesignSystem") {
    return (
      <CartProvider>
        <UserLibraryProvider seed={LIBRARY_SEED} savedSeed={LIBRARY_SAVED_SEED}>
          <UserAccountProvider initialTier="anonymous" initialPlayCounts={DEMO_PLAY_COUNTS}>
            <PlayerProvider>
              <CreditsProvider>
                <TopProgressBar loading={navLoading} />
                <div key="ds" className="h-screen [animation:pageFadeIn_250ms_ease-out]">
                  <DesignSystem />
                </div>
              </CreditsProvider>
            </PlayerProvider>
          </UserAccountProvider>
        </UserLibraryProvider>
      </CartProvider>
    )
  }

  return (
    <CartProvider>
    <UserLibraryProvider seed={LIBRARY_SEED} savedSeed={LIBRARY_SAVED_SEED}>
    <UserAccountProvider initialTier="anonymous" initialPlayCounts={DEMO_PLAY_COUNTS}>
    {/* The player wraps the credits: the credits dialog's track bars play
        their track and show the one playing. */}
    <PlayerProvider>
    <CreditsProvider>
    <AddToPlaylistProvider>
    <CreatePlaylistProvider>
    <FilesPurchaseProvider>
    <PlaylistEditorProvider>
    <DetailActionsProvider>
    {/* Top progress bar — fires on every activeNav change. Sits
        outside the keyed AppShell wrapper so it isn't remounted
        on internal nav. */}
    <TopProgressBar loading={navLoading} />
    {/* Viewport readout for chasing `--kb` on a real phone. Renders
        nothing without `?kbdebug` in the URL. */}
    <KeyboardProbe />
    {embedded && <ShellBridge />}
    {/* Outer keyed wrapper — stable key="app" while inside the
        prototype, so internal navigation doesn't remount the
        AppShell (which would kill sidebar state). The animation
        only fires once when transitioning into the AppShell from
        the DS route.

        `h-svh`, not `h-screen`: 100vh on a phone is the height with the
        browser bar gone, but the page itself never scrolls here (the
        inner column does), so the bar never goes and the bottom of a
        100vh shell sits under it — taking the footer nav, which is
        pinned to that bottom, off the screen. Device emulation has no
        browser bar, so it only showed on a real phone. */}
    <div key="app" className="flex h-svh bg-background [animation:pageFadeIn_250ms_ease-out]">
      {/* On phones the sidebar is dropped for a bottom tab bar; the
          content takes the full width. */}
      {!footerNav && (
        <Sidebar
          collapsed={collapsed}
          onCollapsedChange={setCollapsed}
          activeNav={activeNav}
          onNavChange={navigate}
        />
      )}
      {/* `id="app-content"` is the portal target for the floating
          BulkActionBar — it pins to this fixed-height, content-area box
          (relative, excludes the sidebar) so it stays at the bottom of
          the viewport regardless of how far the list scrolls. */}
      <main id="app-content" className="flex-1 min-w-0 flex flex-col relative">
        {/* Offline: a strip ABOVE everything else in the column, in flow, so
            it pushes the top bar and the page down instead of covering
            them. Renders nothing while online. */}
        <OfflineBanner />
        {/* The top bar is absolute over the scroll area; this box is what it
            is absolute TO, so the banner above can sit outside it. */}
        <div className="relative flex min-h-0 flex-1 flex-col">
        {/* Back lives in the chrome (top bar), not a page gutter — so it's
            unaffected by the responsive px-page gutter. Shown on the
            media-detail pages, returning to their list. On phones the
            desktop Topbar is swapped for the frosted MobileAppHeader,
            which lives INSIDE the scroll container below (sticky) so page
            content scrolls under its glass. */}
        {/* Frosted topbar overlays the scroll area (absolute, not in
            flow) so page content scrolls UNDER its glass — same as the
            mobile FooterNav. The scroll area gets `pt-[54px]` to start
            content below it, preserving the original layout. */}
        {!footerNav && (
          <Topbar
            onBack={DETAIL_BACK[activeNav] || params.has("from") ? goBack : undefined}
            actions={<TopbarDefaultActions />}
            className={cn(
              "absolute inset-x-0 top-0 z-30 transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-none",
              // Keyboard focus inside brings it back: a bar that holds the
              // focus must not be off screen.
              topbarHidden && "-translate-y-full focus-within:translate-y-0",
            )}
          />
        )}
        {/* Bottom gutter on every page so content can always scroll clear of
            the floating player bar (desktop) / footer-nav + mini bar (mobile)
            — nothing ever hides behind them. */}
        <div
          ref={scrollRef}
          onScroll={onShellScroll}
          style={{ "--topbar-shift": topbarHidden ? "-54px" : "0px" } as React.CSSProperties}
          className={cn("flex-1 overflow-auto pb-32", !footerNav && "pt-[54px]")}
        >
          {/* Phone header — sticky top of the scroll area so the frosted
              glass reads against scrolling content. Sits OUTSIDE the
              keyed fade wrapper so it doesn't re-fade on every nav. */}
          {footerNav && (
            <MobileAppHeader
              activeNav={activeNav}
              onNavChange={navigate}
              onBack={DETAIL_BACK[activeNav] || params.has("from") ? goBack : undefined}
            />
          )}
          {/* `key={activeNav}` remounts the inner wrapper on every
              navigation, which lets the enter run once per view swap.
              `page-enter` staggers the view's SECTIONS (see app.css) rather
              than fading the whole screen as one block — the eye gets an
              order to follow, and the first chunk lands sooner than the old
              single 250ms fade finished. */}
          <div key={activeNav} className="page-enter">
            {activeNav === "Home"      && <HomeView onNavigate={navigate} />}
            {activeNav === "Explore"   && (
              searchQuery ? <SearchResultsView query={searchQuery} /> : <ExplorePlaceholder />
            )}
            {activeNav === "Purchases" && <PurchasesView />}
            {activeNav === "Settings"  && <SettingsView />}
            {activeNav === "Library"   && <LibraryAllView />}
            {activeNav === "Albums"    && <LibraryAlbumsView />}
            {activeNav === "Artists"   && <LibraryArtistsView />}
            {activeNav === "Playlists" && <LibraryPlaylistsView />}
            {activeNav === "Artist"    && <ArtistProfileView />}
            {activeNav === "ArtistSongs" && <ArtistTopSongsView />}
            {activeNav === "RailList" && <RailListView />}
            {activeNav === "MenuOptions" && <MenuOptionsView />}
            {activeNav === "OfflineModel" && <OfflineModelView />}
            {activeNav === "Album"     && <AlbumDetailView />}
            {activeNav === "Playlist"  && <PlaylistDetailView />}
            {Object.keys(STUDIO_TABS).includes(activeNav) && (
              <StudioView
                page={activeNav}
                onOpenUpload={() => { setUploadOpen(true); setUploadMinimized(false) }}
              />
            )}
            {activeNav === "Songs"     && <LibrarySongsView />}
            {activeNav === "Experiments" && <ExperimentsView />}
          </div>
        </div>
        </div>

        {/* Persistent player — one instance, shown only on the music
            "listening" surfaces (not Studio / Settings / Wallet / Shop /
            Purchases, where playback isn't the context). Reads the global
            player store; renders nothing until a track is played. */}
        {LISTENING_PAGES.has(activeNav) && <AppPlayer footerNav={footerNav} />}

        {/* Mobile bottom tab bar — replaces the sidebar below the
            footer-nav gate (608). Absolute within main so it overlays
            the (full-width) content. */}
        {footerNav && <FooterNav activeNav={activeNav} onNavChange={navigate} />}

        {/* Global upload dialog — absolute within main, sidebar stays visible */}
        {uploadOpen && (
          <div className="absolute inset-0 z-50">
            <UploadMusicDialog
              onClose={() => { setUploadOpen(false); setUploadMinimized(false) }}
              onMinimize={() => { setUploadOpen(false); setUploadMinimized(true) }}
              onProgressChange={setUploadProgress}
            />
          </div>
        )}
      </main>

      {/* Playlist editor — docks beside the content (not an overlay) and
          persists across navigation, so tracks can be dragged in from any
          page. Renders nothing until a playlist is opened for editing. */}
      <PlaylistEditDrawer />

      {/* Global upload toast — always visible when minimized */}
      {uploadMinimized && (
        <div className="fixed top-[86px] right-10 z-50 flex items-center gap-3 pl-3 pr-2 py-2 rounded-xl bg-background border border-border shadow-lg">
          <div className="flex flex-col gap-1 min-w-[160px]">
            <div className="flex items-center justify-between gap-4">
              <span className="text-small font-medium text-foreground leading-tight">Uploading music</span>
              <span className="text-xsmall text-muted-foreground font-normal leading-tight">{uploadProgress}%</span>
            </div>
            <div className="h-1 rounded-full bg-secondary overflow-hidden">
              <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${uploadProgress}%` }} />
            </div>
          </div>
          <button
            onClick={() => { setUploadMinimized(false); setUploadOpen(true) }}
            className="size-7 flex items-center justify-center rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors ml-1"
          >
            <Maximize2 className="size-3.5" />
          </button>
        </div>
      )}
    </div>
    </DetailActionsProvider>
    </PlaylistEditorProvider>
    </FilesPurchaseProvider>
    </CreatePlaylistProvider>
    </AddToPlaylistProvider>
    </CreditsProvider>
    </PlayerProvider>
    </UserAccountProvider>
    </UserLibraryProvider>
    </CartProvider>
  )
}
