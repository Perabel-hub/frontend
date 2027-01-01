import type { Locale } from "@/features/i18n/locale";
type Section = [string, string];
type Policy = { title: string; note: string; sections: Section[] };
type Kind = "privacy" | "terms";
export const policies: Record<Kind, Record<Locale, Policy>> = {
  privacy: {
    ko:{title:"개인정보처리방침",note:"운영자 검토용 초안 · 시행일, 운영자 및 개인정보 보호책임자 연락처, 보유 기간, 처리위탁 및 국외 이전 조건을 확정한 후 정식 시행할 예정입니다.",sections:[
      ["1. 처리 목적 및 항목","Perabel은 온라인 보드게임 제공, 이용자 식별, 대국 진행, 서비스 보안 및 장애 대응을 위해 개인정보를 처리합니다. Google 로그인에서는 계정 고유 식별자 및 이메일 인증 여부를 확인합니다. 서비스 DB에는 계정 식별자, 가입·수정일, 이용자가 입력한 닉네임·한 줄 소개·프로필 이미지 저장 키가 기록됩니다. 인증 과정에서는 세션 식별자, 토큰 해시 및 만료 시각을 저장합니다."],
      ["2. 게임 이용 및 공개 정보","닉네임과 프로필 사진은 다른 참가자에게 표시됩니다. 방 이름, 대국 상태 및 채팅은 해당 기능 제공에 필요한 범위에서 참가자·관전자에게 표시될 수 있습니다. 채팅 등에 다른 사람의 개인정보를 올리지 마세요."],
      ["3. 자동 수집 및 쿠키","보안 및 오류 진단을 위해 HTTP 요청 경로, 방법, IP 주소가 기록됩니다. 인증 쿠키는 로그인 유지에 사용되며 언어 설정 쿠키는 선택한 언어를 1년간 기억합니다. 브라우저 설정에서 삭제하거나 거부할 수 있으며, 인증 쿠키를 거부하면 로그인이 제한될 수 있습니다.\n로비와 메뉴 화면에는 Google 애드센스 광고가 표시될 수 있습니다. Google을 포함한 제3자 광고 사업자는 쿠키를 사용하여 이용자의 이전 방문 기록을 바탕으로 광고를 게재합니다. 맞춤 광고는 Google 광고 설정(adssettings.google.com)에서 해제할 수 있으며, Google의 정보 이용 방식은 policies.google.com/technologies/partner-sites에서 확인할 수 있습니다."],
      ["4. 보유 및 파기","접근 토큰은 15분, 갱신 세션은 7일의 만료 기준을 두며 만료된 인증 레코드는 DB TTL 정책을 통해 삭제됩니다. 계정, 프로필 사진, 운영 로그의 확정 보유 기간과 삭제 절차는 운영자가 검토 중입니다. 보유 목적 달성 또는 유효한 삭제 요청 시 법령상 보존이 필요한 경우를 제외하고 삭제하도록 운영 정책을 확정해야 합니다."],
      ["5. 처리위탁과 국외 이전","Google OAuth 인증, Google Cloud 인프라와 프로필 이미지 저장소를 이용합니다. 위탁·국외 이전 여부, 수탁자, 이전 국가, 항목, 목적, 시기·방법, 보유 기간 및 거부 방법은 실제 배포 환경과 계약을 확인하여 정식 방침에 안내해야 합니다. 광고 게재를 위해 Google 애드센스를 이용합니다."],
      ["6. 안전조치 및 권리","서비스는 인증 토큰 해시, 권한 검증 및 HTTPS 사용으로 정보를 보호하도록 설계되어 있습니다. 이용자는 열람, 정정·삭제, 처리정지 등을 요청할 수 있으며 법정대리인 권리도 관련 법령에 따릅니다. 개인정보 보호책임자 및 문의 접수 연락처는 운영자 확인 후 공개해야 합니다. 권리 침해에 관한 상담은 개인정보침해 신고센터(privacy.kisa.or.kr)에서도 받을 수 있습니다."],
      ["7. 변경","처리방침의 시행일과 변경 내용은 정식 방침을 확정한 후 이 페이지에서 안내합니다."]
    ]},
    en:{title:"Privacy policy",note:"Draft for operator review. The effective date, operator/contact details, retention schedules, processors and international-transfer terms must be confirmed before adoption.",sections:[
      ["1. Purposes and data","Perabel processes data to provide online board games, identify users, operate matches, maintain security and troubleshoot. Google sign-in verifies the account identifier and email verification status. The database records account IDs, creation/update dates, optional nickname, bio and profile image key, plus session identifiers, token hashes and expiration times."],
      ["2. Games and visible information","Nicknames and profile photos are visible to other participants. Room names, match state and chat may be visible to players and spectators as needed. Do not post other people's personal information in chat."],
      ["3. Logs and cookies","HTTP request paths, methods and IP addresses are logged for security and diagnostics. Authentication cookies support login; the language preference cookie lasts one year. You can clear or block cookies in browser settings, but blocking authentication cookies may prevent sign-in.\nThe lobby and menu pages may show Google AdSense ads. Third-party vendors, including Google, use cookies to serve ads based on your prior visits to this and other websites. You can opt out of personalized advertising in Google's Ads Settings (adssettings.google.com) and read how Google uses this information at policies.google.com/technologies/partner-sites."],
      ["4. Retention and deletion","Access tokens expire after 15 minutes and refresh sessions after seven days; database TTL policies remove expired authentication records. Retention and deletion procedures for accounts, photos and operation logs require operator confirmation. Data deletion procedures must honor valid requests and applicable legal retention obligations."],
      ["5. Processors and international transfers","The service uses Google OAuth, Google Cloud infrastructure, profile image storage and Google AdSense for advertising. Processor identity, destination, data, purpose, timing, methods, retention and refusal options must be verified and disclosed before final adoption."],
      ["6. Security and rights","The service is designed to use token hashing, access control and HTTPS. Users may request access, correction, deletion or restriction under applicable laws, including representative rights. Privacy contact details require operator confirmation. You may also consult privacy.kisa.or.kr."],
      ["7. Changes","The effective date and revisions will be published here after the policy is approved."]
    ]},
    ja:{title:"プライバシーポリシー",note:"運営者確認用の草案です。施行日、運営者・個人情報保護責任者の連絡先、保存期間、委託・国外移転の条件を確定してから正式に施行します。",sections:[
      ["1. 利用目的と項目","Perabelはオンラインボードゲームの提供、利用者識別、対局運営、安全管理、障害対応のために情報を処理します。Googleログインではアカウント識別子とメール認証状態を確認します。DBにはアカウントID、作成・更新日、ニックネーム、紹介文、画像保存キー、セッションID、トークンハッシュ、有効期限を記録します。"],
      ["2. ゲームと公開情報","ニックネームとプロフィール画像は他の参加者に表示されます。ルーム名、対局状態、チャットは機能提供のため参加者・観戦者に表示される場合があります。他人の個人情報を投稿しないでください。"],
      ["3. ログとCookie","安全管理と診断のためHTTPリクエストのパス、方法、IPアドレスを記録します。認証Cookieはログイン維持に使用し、言語設定Cookieは1年間保存します。ブラウザーで削除・拒否できますが、認証Cookieを拒否するとログインできない場合があります。\nロビーとメニュー画面にはGoogle AdSenseの広告が表示される場合があります。Googleを含む第三者配信事業者は、Cookieを使用して過去のアクセス情報に基づく広告を配信します。パーソナライズ広告はGoogleの広告設定（adssettings.google.com）で無効にでき、Googleによる情報の利用方法はpolicies.google.com/technologies/partner-sitesで確認できます。"],
      ["4. 保存と削除","アクセストークンは15分、更新セッションは7日で期限が切れ、DBのTTL設定で期限切れの認証記録を削除します。アカウント・画像・運用ログの保存期間と削除手順は運営者の確認が必要です。法令上の保存義務と有効な削除要求を考慮します。"],
      ["5. 委託・国外移転","Google OAuth、Google Cloudインフラ、プロフィール画像ストレージ、広告配信のためのGoogle AdSenseを利用します。委託先、移転先、項目、目的、時期・方法、保存期間、拒否方法は正式施行前に実態を確認して開示します。"],
      ["6. 安全管理と権利","トークンのハッシュ化、権限確認、HTTPSを使用する設計です。適用法令に従い開示、訂正、削除、処理停止等を請求できます。法定代理人の権利も同様です。問い合わせ先は運営者確認後に公開します。privacy.kisa.or.krでも相談できます。"],
      ["7. 変更","正式な方針の確定後、施行日と変更内容をこのページに掲載します。"]
    ]}
  },
  terms:{
    ko:{title:"이용약관",note:"운영자 검토용 초안 · 운영자 정보, 문의 및 이의제기 접수 방법, 시행일을 확정하고 필요한 동의 절차를 구현한 후 적용합니다.",sections:[
      ["1. 목적과 서비스","이 약관은 Perabel 온라인 보드게임 서비스의 이용 조건과 이용자·운영자의 권리 및 의무에 관한 사항을 정합니다. 오목, 바둑, 장기, 체스, 리버스 등의 방 개설, 대국, 관전, 채팅 기능을 제공합니다."],
      ["2. 계정과 이용","방 개설 및 게임 참가에는 Google 로그인이 필요할 수 있습니다. 이용자는 계정을 안전하게 관리하고 타인의 계정을 사용하지 않아야 합니다. 이용자가 직접 입력한 닉네임과 콘텐츠에 대한 책임은 이용자에게 있습니다."],
      ["3. 이용자 준수 사항","부정 프로그램·자동화 도구를 통한 대국 조작, 취약점 악용, 타인 사칭, 개인정보 무단 공개, 괴롭힘, 스팸 및 서비스 방해를 금지합니다. 각 게임 규칙을 준수하고 다른 이용자를 존중해야 합니다."],
      ["4. 운영 및 이용 제한","방장은 방 관리에 필요한 권한을 가지며 서비스 운영자는 위반 행위에 대해 필요한 범위의 이용 제한을 할 수 있습니다. 제한 사유와 기간은 위반 정도에 비례해야 하며, 가능한 경우 통지 및 이의제기 기회를 제공합니다."],
      ["5. 게임 결과와 서비스 변경","게임 상태는 서버의 규칙 검증에 따라 결정됩니다. 서비스 점검, 오류 또는 연결 문제로 대국이 중단될 수 있습니다. 운영자는 서비스 안정화를 위해 기능을 수정할 수 있으며 중요한 변경 및 중단은 합리적으로 안내합니다."],
      ["6. 콘텐츠 및 책임","이용자가 작성한 콘텐츠의 권리는 원칙적으로 작성자에게 있으며 서비스 표시를 위해 필요한 범위에서 처리합니다. 운영자 또는 이용자의 책임은 관계 법령에 따르며 이 약관은 법률상 보장되는 권리를 제한하지 않습니다."],
      ["7. 변경 및 분쟁","변경 약관은 적용 전 내용을 알기 쉽게 공지하고 관련 법령에 따라 필요한 동의를 받습니다. 분쟁은 당사자 간 협의를 우선하며 해결되지 않을 경우 관계 법령과 관할 규정에 따릅니다. 문의 접수 방법은 운영자 확인 후 명시합니다."]
    ]},
    en:{title:"Terms of service",note:"Draft for operator review. The operator's identity, contact and appeal process, effective date and required acceptance flow must be confirmed before adoption.",sections:[
      ["1. Purpose and services","These terms describe the rights and duties of users and the operator of Perabel, an online board-game service. Features include room creation, playing, spectating and chat for Gomoku, Go, Janggi, Chess and Reversi."],
      ["2. Accounts","Google sign-in may be required to create or join rooms. Safeguard your account and do not use someone else's account. Users are responsible for nicknames and content they submit."],
      ["3. Conduct","Do not manipulate games with unauthorized tools, exploit vulnerabilities, impersonate others, disclose personal data without permission, harass, spam or disrupt the service. Respect other users and the game rules."],
      ["4. Moderation","Room hosts can manage their rooms. The operator may impose proportionate restrictions for violations, with notice and an opportunity to appeal where feasible."],
      ["5. Results and changes","Game states are determined by server-side rules. Maintenance, defects or connection issues can interrupt games. The operator may improve features and will reasonably notify users of significant changes or interruptions."],
      ["6. Content and liability","Users generally retain rights in their content, which is processed as needed to display it. Liability follows applicable law; these terms do not waive statutory rights."],
      ["7. Updates and disputes","Material revisions will be clearly announced before application and legally required acceptance obtained. Parties should first seek an amicable resolution; otherwise applicable legal and jurisdiction rules apply. Contact details require operator confirmation."]
    ]},
    ja:{title:"利用規約",note:"運営者確認用の草案です。運営者情報、問い合わせ・異議申し立て方法、施行日、必要な同意手続を確定後に適用します。",sections:[
      ["1. 目的とサービス","本規約はオンラインボードゲームサービスPerabelの利用条件、利用者と運営者の権利・義務を定めます。五目並べ、囲碁、韓国将棋、チェス、リバーシなどのルーム作成、対局、観戦、チャットを提供します。"],
      ["2. アカウント","ルームの作成・参加にはGoogleログインが必要な場合があります。アカウントを安全に管理し、他人のアカウントを使用しないでください。投稿したニックネームやコンテンツには利用者が責任を負います。"],
      ["3. 禁止行為","不正ツールによる対局操作、脆弱性の悪用、なりすまし、無断での個人情報公開、嫌がらせ、スパム、サービス妨害を禁止します。ゲームルールと他の利用者を尊重してください。"],
      ["4. 運営と制限","ホストはルームを管理できます。違反に対して運営者は程度に応じた制限を設け、可能な場合は通知と異議申し立ての機会を提供します。"],
      ["5. 対局結果と変更","対局状態はサーバーのルール検証に従います。保守、障害、接続問題で中断する場合があります。重要な機能変更や中断は合理的な方法で告知します。"],
      ["6. コンテンツと責任","投稿内容の権利は原則として投稿者に帰属し、表示に必要な範囲で処理します。責任は適用法令に従い、法定の権利を制限しません。"],
      ["7. 変更と紛争","改定前に内容を明確に告知し、法令上必要な同意を取得します。紛争は協議を優先し、解決しない場合は適用法令と管轄規定に従います。問い合わせ方法は運営者確認後に明示します。"]
    ]}
  }
};
