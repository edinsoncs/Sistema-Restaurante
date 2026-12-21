export type Language = "es" | "en" | "fr" | "zh" | "ru" | "pt";
export type BusinessType =
  | "restaurant"
  | "cafe"
  | "bar"
  | "fastFood"
  | "pizzeria"
  | "bakery"
  | "foodTruck"
  | "darkKitchen";
export type DataProvider = "supabase" | "firebase";

export type InstallState = {
  language: Language;
  businessType: BusinessType;
  restaurantName: string;
  username: string;
  password: string;
  provider: DataProvider;
};

export const STORAGE_KEY = "sistema-restaurante-install";
export const PASSWORD_MIN_LENGTH = 6;

export const defaultState: InstallState = {
  language: "es",
  businessType: "restaurant",
  restaurantName: "",
  username: "",
  password: "",
  provider: "supabase"
};

export const languages: { id: Language; label: string; english: string; flag: string }[] = [
  { id: "es", label: "Español", english: "Spanish", flag: "🇪🇸" },
  { id: "en", label: "English", english: "English", flag: "🇬🇧" },
  { id: "fr", label: "Français", english: "French", flag: "🇫🇷" },
  { id: "zh", label: "中文", english: "Chinese", flag: "🇨🇳" },
  { id: "ru", label: "Русский", english: "Russian", flag: "🇷🇺" },
  { id: "pt", label: "Português", english: "Portuguese", flag: "🇵🇹" }
];

export const businessTypes: { id: BusinessType; labelKey: BusinessType; descKey: `${BusinessType}Desc` }[] = [
  { id: "restaurant", labelKey: "restaurant", descKey: "restaurantDesc" },
  { id: "cafe", labelKey: "cafe", descKey: "cafeDesc" },
  { id: "bar", labelKey: "bar", descKey: "barDesc" },
  { id: "fastFood", labelKey: "fastFood", descKey: "fastFoodDesc" },
  { id: "pizzeria", labelKey: "pizzeria", descKey: "pizzeriaDesc" },
  { id: "bakery", labelKey: "bakery", descKey: "bakeryDesc" },
  { id: "foodTruck", labelKey: "foodTruck", descKey: "foodTruckDesc" },
  { id: "darkKitchen", labelKey: "darkKitchen", descKey: "darkKitchenDesc" }
];

export const providers: { id: DataProvider; label: string }[] = [
  { id: "supabase", label: "Supabase" },
  { id: "firebase", label: "Firebase" }
];

export type CopyKey =
  | "appTitle"
  | "appSubtitle"
  | "stepLanguage"
  | "stepBusiness"
  | "stepCredentials"
  | "stepProvider"
  | "stepSummary"
  | "language"
  | "businessType"
  | "restaurantName"
  | "adminUser"
  | "password"
  | "passwordHint"
  | "provider"
  | "providerReady"
  | "providerMissing"
  | "next"
  | "back"
  | "finish"
  | "installing"
  | "installed"
  | "openPanel"
  | "restart"
  | "ready"
  | "missing"
  | "restaurant"
  | "cafe"
  | "summaryTitle"
  | "summaryDesc"
  | "metricProvider"
  | "metricConnection"
  | "metricUser"
  | "languageHint"
  | "businessHint"
  | "credentialsTitle"
  | "credentialsHint"
  | "providerHint"
  | "stepOf"
  | "restaurantDesc"
  | "cafeDesc"
  | "bar"
  | "barDesc"
  | "fastFood"
  | "fastFoodDesc"
  | "pizzeria"
  | "pizzeriaDesc"
  | "bakery"
  | "bakeryDesc"
  | "foodTruck"
  | "foodTruckDesc"
  | "darkKitchen"
  | "darkKitchenDesc"
  | "successTitle"
  | "successDesc"
  | "summaryHeading"
  | "metricBusinessName"
  | "metricBusinessType"
  | "metricLanguage"
  | "metricPassword"
  | "passwordHidden"
  | "accessTitle"
  | "accessWarning"
  | "accessWarningNoPass"
  | "downloadAccess"
  | "downloaded"
  | "envNextStep"
  | "panelUrl"
  | "installedAt"
  | "fileTitle"
  | "fileKeep";

export type Copy = Record<CopyKey, string>;

export const copy: Record<Language, Copy> = {
  es: {
    appTitle: "Instala tu sistema",
    appSubtitle: "Configura el primer acceso y conecta tu proveedor de datos en pocos pasos.",
    stepLanguage: "Idioma",
    stepBusiness: "Negocio",
    stepCredentials: "Credenciales",
    stepProvider: "Proveedor",
    stepSummary: "Resumen",
    language: "Elige el idioma de la interfaz",
    businessType: "Tipo de negocio",
    restaurantName: "Nombre del local",
    adminUser: "Usuario administrador",
    password: "Contraseña",
    passwordHint: "Mínimo 6 caracteres",
    provider: "Proveedor de datos",
    providerReady: "Variables listas",
    providerMissing: "Configura el archivo .env.local",
    next: "Continuar",
    back: "Atrás",
    finish: "Finalizar instalación",
    installing: "Instalando…",
    installed: "Instalación completa",
    openPanel: "Entrar al panel",
    restart: "Reinstalar",
    ready: "conectado",
    missing: "sin configurar",
    restaurant: "Restaurante",
    cafe: "Cafetería",
    summaryTitle: "Todo listo",
    summaryDesc: "Revisa la configuración antes de terminar.",
    metricProvider: "Proveedor",
    metricConnection: "Conexión",
    metricUser: "Usuario",
    languageHint: "Podrás cambiarlo más adelante desde la configuración.",
    businessHint: "Adaptaremos el menú, las mesas y los informes a tu tipo de local.",
    credentialsTitle: "Crea tu acceso de administrador",
    credentialsHint: "Con esta cuenta gestionarás el sistema y a tu equipo.",
    providerHint: "Elige dónde se guardarán tus datos. Las claves se configuran en .env.local.",
    stepOf: "Paso {current} de {total}",
    restaurantDesc: "Servicio en mesa, cocina y comandas",
    cafeDesc: "Barra, pedidos rápidos y para llevar",
    bar: "Bar",
    barDesc: "Tragos, picoteo y cuentas por mesa",
    fastFood: "Comida rápida",
    fastFoodDesc: "Mostrador, combos y alta rotación",
    pizzeria: "Pizzería",
    pizzeriaDesc: "Pizzas, delivery y pedidos por teléfono",
    bakery: "Panadería y pastelería",
    bakeryDesc: "Vitrina, producción diaria y encargos",
    foodTruck: "Food truck",
    foodTruckDesc: "Menú corto, cobro ágil y punto móvil",
    darkKitchen: "Cocina oculta",
    darkKitchenDesc: "Solo delivery y apps de reparto",
    successTitle: "{name} está listo",
    successDesc: "Tu sistema quedó configurado. Revisa el resumen y guarda tus accesos antes de entrar al panel.",
    summaryHeading: "Resumen de la instalación",
    metricBusinessName: "Local",
    metricBusinessType: "Tipo de negocio",
    metricLanguage: "Idioma",
    metricPassword: "Contraseña",
    passwordHidden: "Definida durante la instalación",
    accessTitle: "Guarda tus accesos",
    accessWarning: "Descarga un archivo con tu usuario y contraseña. Por seguridad, la contraseña no se volverá a mostrar.",
    accessWarningNoPass: "La contraseña ya no está disponible en esta sesión; el archivo incluirá el resto de los datos.",
    downloadAccess: "Descargar accesos",
    downloaded: "Descargado",
    envNextStep: "Siguiente paso: agrega las claves de {provider} en el archivo .env.local para conectar tus datos.",
    panelUrl: "Dirección del panel",
    installedAt: "Fecha de instalación",
    fileTitle: "ACCESOS — SISTEMA RESTAURANTE",
    fileKeep: "Guarda este archivo en un lugar seguro y no lo compartas."
  },
  en: {
    appTitle: "Install your system",
    appSubtitle: "Set up the first access and connect your data provider in a few steps.",
    stepLanguage: "Language",
    stepBusiness: "Business",
    stepCredentials: "Credentials",
    stepProvider: "Provider",
    stepSummary: "Summary",
    language: "Choose the interface language",
    businessType: "Business type",
    restaurantName: "Business name",
    adminUser: "Admin user",
    password: "Password",
    passwordHint: "At least 6 characters",
    provider: "Data provider",
    providerReady: "Variables ready",
    providerMissing: "Set up the .env.local file",
    next: "Continue",
    back: "Back",
    finish: "Finish setup",
    installing: "Installing…",
    installed: "Setup complete",
    openPanel: "Open dashboard",
    restart: "Reinstall",
    ready: "connected",
    missing: "not set",
    restaurant: "Restaurant",
    cafe: "Cafe",
    summaryTitle: "All set",
    summaryDesc: "Review the configuration before finishing.",
    metricProvider: "Provider",
    metricConnection: "Connection",
    metricUser: "User",
    languageHint: "You can change it later in settings.",
    businessHint: "We'll tailor menus, tables and reports to your type of venue.",
    credentialsTitle: "Create your admin access",
    credentialsHint: "You'll use this account to manage the system and your team.",
    providerHint: "Choose where your data will be stored. Keys are set in .env.local.",
    stepOf: "Step {current} of {total}",
    restaurantDesc: "Table service, kitchen and orders",
    cafeDesc: "Counter, quick orders and takeaway",
    bar: "Bar",
    barDesc: "Drinks, small plates and table tabs",
    fastFood: "Fast food",
    fastFoodDesc: "Counter, combos and high turnover",
    pizzeria: "Pizzeria",
    pizzeriaDesc: "Pizzas, delivery and phone orders",
    bakery: "Bakery & pastry",
    bakeryDesc: "Display case, daily production and pre-orders",
    foodTruck: "Food truck",
    foodTruckDesc: "Short menu, quick checkout, mobile spot",
    darkKitchen: "Dark kitchen",
    darkKitchenDesc: "Delivery only and delivery apps",
    successTitle: "{name} is ready",
    successDesc: "Your system is set up. Review the summary and save your access details before entering the dashboard.",
    summaryHeading: "Installation summary",
    metricBusinessName: "Business",
    metricBusinessType: "Business type",
    metricLanguage: "Language",
    metricPassword: "Password",
    passwordHidden: "Set during installation",
    accessTitle: "Save your access details",
    accessWarning: "Download a file with your username and password. For security, the password won't be shown again.",
    accessWarningNoPass: "The password is no longer available in this session; the file will include the rest of the details.",
    downloadAccess: "Download access",
    downloaded: "Downloaded",
    envNextStep: "Next step: add your {provider} keys to the .env.local file to connect your data.",
    panelUrl: "Dashboard URL",
    installedAt: "Installed on",
    fileTitle: "ACCESS DETAILS — SISTEMA RESTAURANTE",
    fileKeep: "Keep this file somewhere safe and don't share it."
  },
  fr: {
    appTitle: "Installez votre système",
    appSubtitle: "Configurez le premier accès et connectez votre fournisseur de données en quelques étapes.",
    stepLanguage: "Langue",
    stepBusiness: "Activité",
    stepCredentials: "Identifiants",
    stepProvider: "Fournisseur",
    stepSummary: "Résumé",
    language: "Choisissez la langue de l'interface",
    businessType: "Type d'activité",
    restaurantName: "Nom de l'établissement",
    adminUser: "Utilisateur admin",
    password: "Mot de passe",
    passwordHint: "Au moins 6 caractères",
    provider: "Fournisseur de données",
    providerReady: "Variables prêtes",
    providerMissing: "Configurez le fichier .env.local",
    next: "Continuer",
    back: "Retour",
    finish: "Terminer l'installation",
    installing: "Installation…",
    installed: "Installation terminée",
    openPanel: "Ouvrir le panneau",
    restart: "Réinstaller",
    ready: "connecté",
    missing: "non configuré",
    restaurant: "Restaurant",
    cafe: "Café",
    summaryTitle: "Tout est prêt",
    summaryDesc: "Vérifiez la configuration avant de terminer.",
    metricProvider: "Fournisseur",
    metricConnection: "Connexion",
    metricUser: "Utilisateur",
    languageHint: "Vous pourrez le modifier plus tard dans les paramètres.",
    businessHint: "Nous adapterons le menu, les tables et les rapports à votre établissement.",
    credentialsTitle: "Créez votre accès administrateur",
    credentialsHint: "Ce compte vous permettra de gérer le système et votre équipe.",
    providerHint: "Choisissez où vos données seront stockées. Les clés se configurent dans .env.local.",
    stepOf: "Étape {current} sur {total}",
    restaurantDesc: "Service à table, cuisine et commandes",
    cafeDesc: "Comptoir, commandes rapides et à emporter",
    bar: "Bar",
    barDesc: "Boissons, tapas et additions par table",
    fastFood: "Restauration rapide",
    fastFoodDesc: "Comptoir, menus et forte rotation",
    pizzeria: "Pizzeria",
    pizzeriaDesc: "Pizzas, livraison et commandes par téléphone",
    bakery: "Boulangerie-pâtisserie",
    bakeryDesc: "Vitrine, production quotidienne et commandes",
    foodTruck: "Food truck",
    foodTruckDesc: "Carte courte, encaissement rapide, point mobile",
    darkKitchen: "Dark kitchen",
    darkKitchenDesc: "Livraison uniquement et applis de livraison",
    successTitle: "{name} est prêt",
    successDesc: "Votre système est configuré. Vérifiez le résumé et enregistrez vos accès avant d'ouvrir le tableau de bord.",
    summaryHeading: "Résumé de l'installation",
    metricBusinessName: "Établissement",
    metricBusinessType: "Type d'établissement",
    metricLanguage: "Langue",
    metricPassword: "Mot de passe",
    passwordHidden: "Défini lors de l'installation",
    accessTitle: "Enregistrez vos accès",
    accessWarning: "Téléchargez un fichier avec votre identifiant et votre mot de passe. Par sécurité, le mot de passe ne sera plus affiché.",
    accessWarningNoPass: "Le mot de passe n'est plus disponible dans cette session ; le fichier contiendra les autres informations.",
    downloadAccess: "Télécharger les accès",
    downloaded: "Téléchargé",
    envNextStep: "Étape suivante : ajoutez vos clés {provider} dans le fichier .env.local pour connecter vos données.",
    panelUrl: "Adresse du tableau de bord",
    installedAt: "Installé le",
    fileTitle: "ACCÈS — SISTEMA RESTAURANTE",
    fileKeep: "Conservez ce fichier en lieu sûr et ne le partagez pas."
  },
  zh: {
    appTitle: "安装您的系统",
    appSubtitle: "只需几步即可配置首次访问并连接您的数据提供商。",
    stepLanguage: "语言",
    stepBusiness: "业务",
    stepCredentials: "凭据",
    stepProvider: "提供商",
    stepSummary: "摘要",
    language: "选择界面语言",
    businessType: "业务类型",
    restaurantName: "店铺名称",
    adminUser: "管理员用户",
    password: "密码",
    passwordHint: "至少 6 个字符",
    provider: "数据提供商",
    providerReady: "变量已就绪",
    providerMissing: "请配置 .env.local 文件",
    next: "继续",
    back: "返回",
    finish: "完成安装",
    installing: "安装中…",
    installed: "安装完成",
    openPanel: "进入面板",
    restart: "重新安装",
    ready: "已连接",
    missing: "未配置",
    restaurant: "餐厅",
    cafe: "咖啡馆",
    summaryTitle: "一切就绪",
    summaryDesc: "完成前请检查配置。",
    metricProvider: "提供商",
    metricConnection: "连接",
    metricUser: "用户",
    languageHint: "之后可以在设置中更改。",
    businessHint: "我们会根据您的门店类型调整菜单、餐桌和报表。",
    credentialsTitle: "创建管理员账户",
    credentialsHint: "您将使用此账户管理系统和团队。",
    providerHint: "选择数据的存储位置。密钥在 .env.local 中配置。",
    stepOf: "第 {current} 步，共 {total} 步",
    restaurantDesc: "堂食服务、厨房与点单",
    cafeDesc: "吧台、快速点单与外带",
    bar: "酒吧",
    barDesc: "酒水、小食与按桌结账",
    fastFood: "快餐",
    fastFoodDesc: "柜台点餐、套餐与高翻台率",
    pizzeria: "披萨店",
    pizzeriaDesc: "披萨、外卖与电话订餐",
    bakery: "面包烘焙店",
    bakeryDesc: "橱窗陈列、每日生产与预订",
    foodTruck: "餐车",
    foodTruckDesc: "精简菜单、快速结账、流动经营",
    darkKitchen: "外卖厨房",
    darkKitchenDesc: "仅外卖与外卖平台",
    successTitle: "{name} 已准备就绪",
    successDesc: "系统已配置完成。进入管理面板前，请查看摘要并保存您的访问信息。",
    summaryHeading: "安装摘要",
    metricBusinessName: "店铺",
    metricBusinessType: "业务类型",
    metricLanguage: "语言",
    metricPassword: "密码",
    passwordHidden: "已在安装时设置",
    accessTitle: "保存您的访问信息",
    accessWarning: "下载包含用户名和密码的文件。出于安全考虑，密码将不会再次显示。",
    accessWarningNoPass: "本次会话中已无法获取密码；文件将包含其余信息。",
    downloadAccess: "下载访问信息",
    downloaded: "已下载",
    envNextStep: "下一步：在 .env.local 文件中添加 {provider} 密钥以连接数据。",
    panelUrl: "管理面板地址",
    installedAt: "安装日期",
    fileTitle: "访问信息 — SISTEMA RESTAURANTE",
    fileKeep: "请将此文件保存在安全的地方，不要分享。"
  },
  ru: {
    appTitle: "Установите систему",
    appSubtitle: "Настройте первый доступ и подключите поставщика данных за несколько шагов.",
    stepLanguage: "Язык",
    stepBusiness: "Бизнес",
    stepCredentials: "Учётные данные",
    stepProvider: "Поставщик",
    stepSummary: "Сводка",
    language: "Выберите язык интерфейса",
    businessType: "Тип бизнеса",
    restaurantName: "Название заведения",
    adminUser: "Администратор",
    password: "Пароль",
    passwordHint: "Минимум 6 символов",
    provider: "Поставщик данных",
    providerReady: "Переменные готовы",
    providerMissing: "Настройте файл .env.local",
    next: "Далее",
    back: "Назад",
    finish: "Завершить установку",
    installing: "Установка…",
    installed: "Установка завершена",
    openPanel: "Открыть панель",
    restart: "Переустановить",
    ready: "подключено",
    missing: "не настроено",
    restaurant: "Ресторан",
    cafe: "Кафе",
    summaryTitle: "Всё готово",
    summaryDesc: "Проверьте настройки перед завершением.",
    metricProvider: "Поставщик",
    metricConnection: "Подключение",
    metricUser: "Пользователь",
    languageHint: "Его можно будет изменить позже в настройках.",
    businessHint: "Мы адаптируем меню, столы и отчёты под формат вашего заведения.",
    credentialsTitle: "Создайте доступ администратора",
    credentialsHint: "С этой учётной записью вы будете управлять системой и командой.",
    providerHint: "Выберите, где будут храниться данные. Ключи задаются в .env.local.",
    stepOf: "Шаг {current} из {total}",
    restaurantDesc: "Обслуживание за столами, кухня и заказы",
    cafeDesc: "Стойка, быстрые заказы и навынос",
    bar: "Бар",
    barDesc: "Напитки, закуски и счета по столам",
    fastFood: "Фастфуд",
    fastFoodDesc: "Стойка, комбо и высокая проходимость",
    pizzeria: "Пиццерия",
    pizzeriaDesc: "Пицца, доставка и заказы по телефону",
    bakery: "Пекарня и кондитерская",
    bakeryDesc: "Витрина, ежедневное производство и предзаказы",
    foodTruck: "Фудтрак",
    foodTruckDesc: "Короткое меню, быстрая оплата, мобильная точка",
    darkKitchen: "Дарк-китчен",
    darkKitchenDesc: "Только доставка и агрегаторы",
    successTitle: "{name} готов к работе",
    successDesc: "Система настроена. Проверьте сводку и сохраните данные доступа, прежде чем войти в панель.",
    summaryHeading: "Сводка установки",
    metricBusinessName: "Заведение",
    metricBusinessType: "Тип заведения",
    metricLanguage: "Язык",
    metricPassword: "Пароль",
    passwordHidden: "Задан при установке",
    accessTitle: "Сохраните данные доступа",
    accessWarning: "Скачайте файл с логином и паролем. В целях безопасности пароль больше не будет показан.",
    accessWarningNoPass: "Пароль больше недоступен в этом сеансе; в файл войдут остальные данные.",
    downloadAccess: "Скачать доступы",
    downloaded: "Скачано",
    envNextStep: "Следующий шаг: добавьте ключи {provider} в файл .env.local, чтобы подключить данные.",
    panelUrl: "Адрес панели",
    installedAt: "Дата установки",
    fileTitle: "ДАННЫЕ ДОСТУПА — SISTEMA RESTAURANTE",
    fileKeep: "Храните этот файл в надёжном месте и никому его не передавайте."
  },
  pt: {
    appTitle: "Instale o seu sistema",
    appSubtitle: "Configure o primeiro acesso e ligue o seu fornecedor de dados em poucos passos.",
    stepLanguage: "Idioma",
    stepBusiness: "Negócio",
    stepCredentials: "Credenciais",
    stepProvider: "Fornecedor",
    stepSummary: "Resumo",
    language: "Escolha o idioma da interface",
    businessType: "Tipo de negócio",
    restaurantName: "Nome do estabelecimento",
    adminUser: "Utilizador admin",
    password: "Palavra-passe",
    passwordHint: "Pelo menos 6 caracteres",
    provider: "Fornecedor de dados",
    providerReady: "Variáveis prontas",
    providerMissing: "Configure o ficheiro .env.local",
    next: "Continuar",
    back: "Voltar",
    finish: "Concluir instalação",
    installing: "A instalar…",
    installed: "Instalação concluída",
    openPanel: "Abrir painel",
    restart: "Reinstalar",
    ready: "ligado",
    missing: "não configurado",
    restaurant: "Restaurante",
    cafe: "Café",
    summaryTitle: "Tudo pronto",
    summaryDesc: "Reveja a configuração antes de terminar.",
    metricProvider: "Fornecedor",
    metricConnection: "Ligação",
    metricUser: "Utilizador",
    languageHint: "Poderá alterá-lo mais tarde nas definições.",
    businessHint: "Vamos adaptar o menu, as mesas e os relatórios ao seu tipo de espaço.",
    credentialsTitle: "Crie o seu acesso de administrador",
    credentialsHint: "Com esta conta irá gerir o sistema e a sua equipa.",
    providerHint: "Escolha onde os seus dados serão guardados. As chaves configuram-se no .env.local.",
    stepOf: "Passo {current} de {total}",
    restaurantDesc: "Serviço à mesa, cozinha e pedidos",
    cafeDesc: "Balcão, pedidos rápidos e take-away",
    bar: "Bar",
    barDesc: "Bebidas, petiscos e contas por mesa",
    fastFood: "Fast food",
    fastFoodDesc: "Balcão, menus e alta rotatividade",
    pizzeria: "Pizzaria",
    pizzeriaDesc: "Pizzas, entregas e pedidos por telefone",
    bakery: "Padaria e pastelaria",
    bakeryDesc: "Montra, produção diária e encomendas",
    foodTruck: "Food truck",
    foodTruckDesc: "Menu curto, pagamento rápido e local móvel",
    darkKitchen: "Cozinha fantasma",
    darkKitchenDesc: "Só entregas e apps de entrega",
    successTitle: "{name} está pronto",
    successDesc: "O seu sistema ficou configurado. Reveja o resumo e guarde os seus acessos antes de entrar no painel.",
    summaryHeading: "Resumo da instalação",
    metricBusinessName: "Estabelecimento",
    metricBusinessType: "Tipo de negócio",
    metricLanguage: "Idioma",
    metricPassword: "Palavra-passe",
    passwordHidden: "Definida durante a instalação",
    accessTitle: "Guarde os seus acessos",
    accessWarning: "Descarregue um ficheiro com o seu utilizador e palavra-passe. Por segurança, a palavra-passe não voltará a ser mostrada.",
    accessWarningNoPass: "A palavra-passe já não está disponível nesta sessão; o ficheiro incluirá os restantes dados.",
    downloadAccess: "Descarregar acessos",
    downloaded: "Descarregado",
    envNextStep: "Próximo passo: adicione as chaves do {provider} no ficheiro .env.local para ligar os seus dados.",
    panelUrl: "Endereço do painel",
    installedAt: "Data de instalação",
    fileTitle: "ACESSOS — SISTEMA RESTAURANTE",
    fileKeep: "Guarde este ficheiro num local seguro e não o partilhe."
  }
};

export function isStepValid(step: number, form: InstallState): boolean {
  switch (step) {
    case 0:
      return true;
    case 1:
      return businessTypes.some((item) => item.id === form.businessType);
    case 2:
      return (
        form.restaurantName.trim().length >= 2 &&
        form.username.trim().length >= 3 &&
        form.password.length >= PASSWORD_MIN_LENGTH
      );
    case 3:
      return form.provider === "supabase" || form.provider === "firebase";
    default:
      return true;
  }
}

export function canFinish(form: InstallState): boolean {
  return [0, 1, 2, 3].every((step) => isStepValid(step, form));
}

export function loadSavedState(): { installed: boolean; state: InstallState } {
  if (typeof window === "undefined") {
    return { installed: false, state: defaultState };
  }
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      return { installed: false, state: defaultState };
    }
    const parsed = JSON.parse(saved) as Partial<InstallState> & { installedAt?: string };
    return {
      installed: Boolean(parsed.installedAt),
      state: {
        ...defaultState,
        ...parsed,
        businessType: businessTypes.some((item) => item.id === parsed.businessType)
          ? (parsed.businessType as BusinessType)
          : defaultState.businessType
      }
    };
  } catch {
    return { installed: false, state: defaultState };
  }
}

export function saveState(form: InstallState, installed: boolean): void {
  if (typeof window === "undefined") return;
  const payload = installed
    ? { ...form, password: "configured", installedAt: new Date().toISOString() }
    : form;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

export function clearState(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(STORAGE_KEY);
}

export function getInstalledAt(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) return null;
    const parsed = JSON.parse(saved) as { installedAt?: string };
    return parsed.installedAt ?? null;
  } catch {
    return null;
  }
}
