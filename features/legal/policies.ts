import type { Locale } from "@/features/i18n/locale";

type Section = [string, string];
type Policy = { title: string; note: string; sections: Section[] };
type Kind = "privacy" | "terms";

export const policies: Record<Kind, Record<Locale, Policy>> = {
  "privacy": {
    "ko": {
      "title": "개인정보처리방침",
      "note": "개정안 · 운영자 확인 및 필수 사항 확정 전 정식 시행되지 않습니다.",
      "sections": [
        [
          "1. 개인정보 처리 목적과 항목",
          "Perabel은 온라인 게임·싱글플레이 서비스 운영, 계정 식별, 게임 참가, 설정 동기화, 보안 및 장애 대응을 위해 필요한 정보를 처리합니다. Google 로그인 과정에서 Google 계정 고유 식별자와 이메일 인증 상태를 확인하며, 계정 식별자·가입일·수정일을 저장합니다. 이용자가 설정한 닉네임, 한 줄 소개, 프로필 이미지와 이미지 저장 키, Petris 등 게임의 계정별 조작 설정을 처리합니다. 로그인 유지 및 인증을 위해 세션 식별자, 토큰 해시와 만료 시각을 저장합니다. 비회원도 제공되는 게임 및 공개 페이지를 이용할 수 있으며, 로그인해야 이용할 수 있는 기능은 제한됩니다."
        ],
        [
          "2. 게임 및 공개 정보",
          "게임 운영을 위해 방 이름, 참가자 식별 정보, 게임 진행 상태, 게임 설정 및 채팅 내용을 처리합니다. 닉네임, 프로필 이미지, 방 정보, 게임 진행 상황 및 채팅은 해당 기능에 따라 다른 이용자 또는 관전자에게 표시될 수 있습니다. 채팅이나 프로필에 본인 또는 다른 사람의 민감한 정보나 연락처를 게시하지 않도록 주의해 주세요."
        ],
        [
          "3. 접속 기록과 저장 기술",
          "서비스 보안과 장애 진단을 위해 IP 주소, HTTP 요청 경로 및 요청 방법 등 접속 정보를 처리할 수 있습니다. 인증 쿠키는 로그인 유지에, 언어 설정 쿠키는 선택한 언어를 기억하는 데 사용됩니다(언어 쿠키의 설정 기간은 1년). 브라우저에서 쿠키를 삭제하거나 차단할 수 있지만 필수 인증 쿠키를 차단하면 로그인 기능이 제한됩니다."
        ],
        [
          "4. 광고 및 행태정보",
          "광고가 활성화된 경우 로비 또는 메뉴에 Google AdSense 광고가 노출될 수 있습니다. Google 등 광고 제공자는 쿠키 및 유사 기술을 이용해 이전 사이트 방문 정보를 기반으로 광고를 제공할 수 있습니다. 맞춤 광고는 Google 광고 설정(https://adssettings.google.com)에서 관리할 수 있으며 Google의 정보 이용 방식은 https://policies.google.com/technologies/partner-sites 에서 확인할 수 있습니다. 광고 제공 및 국외 이전에 필요한 고지·동의 절차는 실제 운영 설정과 이용 지역에 맞춰 확인해야 합니다."
        ],
        [
          "5. 처리 및 보유 기간, 파기",
          "접근 토큰 유효기간은 15분, 갱신 세션 유효기간은 7일이며, 만료된 인증 레코드는 DB의 TTL 정책에 따라 삭제됩니다. 이는 계정 자체의 보관 기간을 의미하지 않습니다. 회원 정보, 프로필 이미지, 게임·채팅 정보, 접속 로그 및 백업 자료의 구체적인 보관 기간과 탈퇴 처리 절차는 정식 시행 전에 확정해야 합니다. 보유 목적을 달성하거나 적법한 삭제 요청을 받은 정보는 법령상 보존 사유가 없는 한 안전하게 삭제하고, 별도 보존이 필요한 정보는 목적을 제한하여 관리하는 것을 원칙으로 합니다."
        ],
        [
          "6. 제공·위탁 및 국외 이전",
          "Google OAuth를 통한 로그인, Google Cloud 인프라 및 프로필 이미지 저장소, 광고 활성화 시 Google AdSense를 이용합니다. 실제 위탁 계약 및 처리 위치에 따라 수탁자, 업무와 보관 기간, 국외 이전 국가·수령자·연락처·항목·목적·시기 및 방법·보유 기간·거부 방법과 효과를 공개해야 합니다. 현재 이 항목은 운영 환경 확인이 필요하며 국외 이전이 없다고 단정하지 않습니다."
        ],
        [
          "7. 이용자의 권리와 보호조치",
          "개인정보 열람, 정정, 삭제, 처리정지, 동의 철회 등 관계 법령상 권리를 행사할 수 있으며 법정대리인도 법령에 따라 요청할 수 있습니다. 인증 토큰 해시, 접근 권한 검증 및 HTTPS 등 기술적 보호 조치를 사용하도록 설계되어 있습니다. 회원 탈퇴와 권리 행사 접수 방법, 개인정보 보호책임자와 문의 연락처는 정식 시행 전에 확정해야 합니다. 침해 상담은 개인정보침해 신고센터(https://privacy.kisa.or.kr)에서도 받을 수 있습니다."
        ],
        [
          "8. 방침의 공개 및 변경",
          "이 페이지는 운영자 검토용 개정안입니다. 정식 시행일과 운영자 정보, 접수 연락처, 보유 기간, 위탁 및 이전 조건이 확정된 후 시행일을 명시하며, 변경 시 변경 내용과 적용 시점을 안내합니다."
        ]
      ]
    },
    "en": {
      "title": "Privacy policy",
      "note": "Revised draft — not effective until the operator confirms the required details.",
      "sections": [
        [
          "1. Purposes and data",
          "Perabel processes information to operate online games and solo play, identify accounts, enable game participation, synchronize settings, maintain security and diagnose faults. Google sign-in verifies a unique account identifier and email verification status. Perabel stores account IDs and creation/update dates, user-provided nicknames, bios, profile images and image storage keys, and account-specific controls for games such as Petris. Session IDs, token hashes and expiration times support authentication. Guests can access available public pages and games; some functions require sign-in."
        ],
        [
          "2. Games and visible information",
          "Room names, participant identifiers, game state, settings and chat are processed to operate games. Nicknames, profile images, room information, game state and chat may be visible to other users or spectators depending on the feature. Avoid posting sensitive information or contact details in profiles or chat."
        ],
        [
          "3. Logs and storage technologies",
          "IP addresses, HTTP request paths and methods may be processed for security and diagnostics. Authentication cookies maintain sign-in; language cookies remember the chosen language for one year. You may remove or block cookies in browser settings; blocking essential authentication cookies may prevent sign-in."
        ],
        [
          "4. Advertising and activity data",
          "When advertising is enabled, lobby or menu screens may display Google AdSense ads. Advertising providers including Google may use cookies or similar technologies to serve ads based on prior site visits. Personalized ads can be managed at https://adssettings.google.com; Google's use of information is explained at https://policies.google.com/technologies/partner-sites. Applicable notices and consent procedures for advertising and international transfers must be confirmed against the actual configuration and region."
        ],
        [
          "5. Retention and deletion",
          "Access tokens expire after 15 minutes and refresh sessions after seven days; expired authentication records are deleted through database TTL policies. These are not account retention periods. Retention periods for accounts, images, game/chat information, access logs and backups and account closure procedures must be confirmed before adoption. Information should be securely deleted when its purpose ends or a valid deletion request is received unless legally required retention applies, in which case its use should be restricted."
        ],
        [
          "6. Disclosure, processors and international transfers",
          "Perabel uses Google OAuth, Google Cloud infrastructure and profile image storage, and Google AdSense when ads are enabled. Actual contracts and processing locations must be verified to disclose processors, tasks, retention, destination countries, recipients and contacts, data categories, purpose, timing and methods, and refusal options and effects. This draft does not assert that no international transfer occurs."
        ],
        [
          "7. Rights and safeguards",
          "Users and their legal representatives may exercise applicable rights such as access, correction, deletion, restriction and withdrawal of consent. The service is designed to use token hashing, access controls and HTTPS. Account closure and rights-request procedures, the privacy officer and contact details require confirmation before adoption. Privacy complaints may also be directed to https://privacy.kisa.or.kr."
        ],
        [
          "8. Publication and changes",
          "This is a revised draft for operator review. The effective date will be specified once operator details, contacts, retention, processors and transfer conditions are confirmed. Revisions and their effective dates will be announced."
        ]
      ]
    },
    "ja": {
      "title": "プライバシーポリシー",
      "note": "改訂案・運営者による必要事項の確認前は正式施行されません。",
      "sections": [
        [
          "1. 利用目的と処理項目",
          "Perabelはオンラインゲーム・一人用ゲームの提供、アカウント識別、ゲーム参加、設定同期、安全管理および障害対応のために情報を処理します。Googleログインではアカウント固有の識別子とメール認証状態を確認し、アカウントIDと作成・更新日時を保存します。利用者が設定したニックネーム、紹介文、プロフィール画像と保存キー、Petrisなどのアカウント別操作設定を処理します。認証にはセッションID、トークンハッシュ、有効期限を使用します。一部機能はログインが必要です。"
        ],
        [
          "2. ゲームと公開情報",
          "ルーム名、参加者識別情報、ゲーム状態、設定、チャットを処理します。機能に応じてニックネーム、プロフィール画像、ルーム情報、進行状況、チャットが他の利用者や観戦者に表示される場合があります。機微情報や連絡先を投稿しないようご注意ください。"
        ],
        [
          "3. アクセス記録と保存技術",
          "安全管理や障害診断のためIPアドレス、HTTPリクエストのパスや方法を処理する場合があります。認証Cookieはログイン維持に、言語Cookieは選択した言語を1年間記憶するために使用します。ブラウザーでCookieを削除・拒否できますが、必須の認証Cookieを拒否するとログインできない場合があります。"
        ],
        [
          "4. 広告と行動情報",
          "広告が有効な場合、ロビーやメニューにGoogle AdSense広告が表示されることがあります。Googleなどの広告事業者はCookie等を利用して過去のサイト訪問に基づく広告を配信する場合があります。パーソナライズ広告はhttps://adssettings.google.com で管理でき、Googleによる情報利用はhttps://policies.google.com/technologies/partner-sites で確認できます。広告・国外移転に必要な告知と同意手続は実際の設定と利用地域に応じて確認します。"
        ],
        [
          "5. 保存期間と削除",
          "アクセストークンは15分、更新セッションは7日で期限切れとなり、期限切れの認証記録はDBのTTL設定で削除します。これはアカウント自体の保存期間ではありません。アカウント、画像、ゲーム・チャット情報、アクセスログ、バックアップの保存期間と退会手続は正式施行前に確定する必要があります。利用目的の終了または有効な削除請求時は、法令上の保存義務を除き安全に削除し、保存義務のある情報は利用目的を限定して管理します。"
        ],
        [
          "6. 提供、委託、国外移転",
          "Google OAuth、Google Cloudインフラ、プロフィール画像ストレージ、広告有効時のGoogle AdSenseを利用します。実際の契約と処理場所に基づいて委託先、業務、保存期間、移転国、受領者・連絡先、項目、目的、時期・方法、拒否方法と影響を確認し開示する必要があります。国外移転がないと断定するものではありません。"
        ],
        [
          "7. 権利と安全管理",
          "利用者および法定代理人は適用法令に基づき開示、訂正、削除、処理停止、同意撤回等を求められます。トークンのハッシュ化、アクセス権限確認、HTTPSを使用する設計です。退会・権利行使手続、個人情報保護責任者、連絡先は正式施行前に確定します。https://privacy.kisa.or.kr でも相談できます。"
        ],
        [
          "8. 公開と変更",
          "本ページは運営者確認用の改訂案です。運営者情報、連絡先、保存期間、委託・国外移転条件を確定後、施行日を明示し、変更内容と適用時期を告知します。"
        ]
      ]
    }
  },
  "terms": {
    "ko": {
      "title": "이용약관",
      "note": "개정안 · 운영자 확인 및 필수 사항 확정 전 정식 시행되지 않습니다.",
      "sections": [
        [
          "제1조 (목적 및 적용 범위)",
          "이 약관은 Perabel(페라벨)이 제공하는 웹 기반 온라인 게임, 싱글플레이, 로비, 방, 관전, 채팅 및 관련 기능의 이용 조건과 운영자·이용자의 권리 및 의무를 정합니다."
        ],
        [
          "제2조 (이용계약 및 계정)",
          "이용자는 제공되는 공개 기능을 비회원으로 이용할 수 있으며, 방 개설, 게임 참가 및 계정별 기능은 Google 로그인이 필요할 수 있습니다. 필요한 약관 안내 및 동의 절차에 따라 계정 이용계약이 성립합니다. 타인 계정 사용 및 사칭을 금지하며 계정 도용을 알게 된 경우 운영자에게 알려야 합니다."
        ],
        [
          "제3조 (서비스 제공 및 이용 방법)",
          "온라인 대국, 룸 생성과 참가, 관전 및 채팅, Petris 등 혼자서 이용하는 게임을 제공합니다. 게임별 규칙과 이용 가능 기능은 서비스 화면에서 안내합니다. 방장은 제공된 권한 범위에서 방을 관리하며 다른 이용자의 권리를 침해해서는 안 됩니다."
        ],
        [
          "제4조 (이용자 의무 및 금지행위)",
          "게임의 공정성을 해치는 핵·매크로·봇·승부 조작, 무단 계정 접근, 취약점 악용, 서버 방해, 사칭, 욕설·괴롭힘·차별, 스팸, 타인의 개인정보 무단 유포 및 불법 콘텐츠 게시를 금지합니다. 접근성 도구 등 정상적인 이용을 위한 기능까지 일률적으로 금지하지 않으며 게임에 허용된 기능은 사용할 수 있습니다."
        ],
        [
          "제5조 (이용 제한 및 이의제기)",
          "위반 시 운영자는 사유와 정도에 따라 경고, 채팅·방 기능 제한, 일정 기간 이용 정지 등 필요한 범위의 조치를 할 수 있습니다. 긴급한 보안·피해 방지는 우선 조치할 수 있으며 가능한 범위에서 사유, 기간, 이의제기 방법을 알립니다. 접수 연락처와 절차는 정식 시행 전 확정해야 합니다."
        ],
        [
          "제6조 (점검, 장애 및 게임 결과)",
          "멀티플레이 게임 결과는 서버에서 확인되는 게임 상태와 게임별 규칙에 따라 처리됩니다. 점검·배포 시 신규 방 생성이나 게임 시작이 제한될 수 있으며 연결 장애 등으로 대국이 중단되거나 결과가 확정되지 않을 수 있습니다. 운영자는 가능한 범위에서 주요 점검 및 변경 사항을 안내하고 장애 복구에 노력합니다."
        ],
        [
          "제7조 (이용요금 및 광고)",
          "현재 무료로 제공되는 기능은 별도 이용료를 요구하지 않습니다. 광고가 표시될 수 있으며 외부 광고주의 서비스에는 해당 제공자의 조건이 적용됩니다. 유료 상품을 도입하는 경우 가격, 제공 조건, 결제·환불 및 청약철회 등 필요한 사항을 별도로 안내하고 관계 법령에 따른 절차를 마련합니다."
        ],
        [
          "제8조 (콘텐츠와 지식재산권)",
          "이용자가 직접 작성한 콘텐츠의 권리는 원칙적으로 작성자에게 귀속되며, 서비스는 표시·전송 등 기능 제공에 필요한 범위에서만 이를 처리합니다. Perabel의 자체 소프트웨어·디자인 및 브랜드는 해당 권리자의 권리에 따르며, 제3자 콘텐츠는 각 권리자에게 귀속됩니다."
        ],
        [
          "제9조 (이용 종료 및 개인정보)",
          "이용자는 서비스 이용을 중단하거나 관계 법령에 따라 회원 탈퇴·개인정보 삭제 등을 요청할 수 있습니다. 로그아웃은 회원 탈퇴와 구별됩니다. 실제 탈퇴 신청 방법 및 보관·파기 조건은 개인정보처리방침에서 정식 안내합니다."
        ],
        [
          "제10조 (책임 및 분쟁 해결)",
          "운영자와 이용자의 책임은 관계 법령에 따릅니다. 이 약관은 운영자의 고의·과실에 따른 법적 책임이나 이용자의 법정 권리를 배제하지 않습니다. 분쟁은 협의를 우선하며 해결되지 않을 경우 적용 법령 및 관할 규정에 따릅니다."
        ],
        [
          "제11조 (약관 변경 및 시행)",
          "중요한 개정 사항은 적용 전 알기 쉽게 공지하고 법령상 필요한 경우 동의를 받습니다. 이 개정안은 운영자 정보, 문의·이의제기 절차, 시행일 및 동의 방식이 확정된 후 정식 적용합니다."
        ]
      ]
    },
    "en": {
      "title": "Terms of service",
      "note": "Revised draft — not effective until the operator confirms the required details.",
      "sections": [
        [
          "Article 1 (Scope)",
          "These terms govern Perabel's web-based online games, solo games, lobby, rooms, spectating, chat and related services, and the rights and duties of the operator and users."
        ],
        [
          "Article 2 (Accounts and agreement)",
          "Guests may use available public features; room creation, participation and account-specific features may require Google sign-in. An account agreement is formed through the applicable notice and acceptance process. Do not impersonate others or use another person's account; report known account compromise."
        ],
        [
          "Article 3 (Services)",
          "Perabel provides online matches, rooms, spectating, chat and solo games such as Petris. Rules and available features are shown in the service. Hosts may manage rooms within their granted permissions without infringing others' rights."
        ],
        [
          "Article 4 (Conduct)",
          "Do not engage in cheating, unauthorized macros or bots, match fixing, unauthorized access, vulnerability exploitation, disruption, impersonation, abuse, harassment, discrimination, spam, unauthorized disclosure of personal information or unlawful content. Legitimate accessibility tools and permitted game features are not categorically prohibited."
        ],
        [
          "Article 5 (Restrictions and appeals)",
          "Proportionate measures may include warnings, chat or room restrictions, and temporary suspension. Urgent security or harm-prevention measures may be taken first. Reasons, duration and appeal methods will be communicated where feasible. Contact and appeal procedures require confirmation before adoption."
        ],
        [
          "Article 6 (Maintenance and results)",
          "Multiplayer results follow verified server state and game rules. Maintenance or deployment may restrict new rooms or games; outages can interrupt gameplay or prevent final results. The operator seeks to communicate significant changes and restore service where feasible."
        ],
        [
          "Article 7 (Fees and advertising)",
          "Features offered for free do not require a separate fee. Advertising may appear; external advertisers' services are subject to their own terms. If paid products are introduced, price, terms, payment, refund and withdrawal procedures will be disclosed in accordance with applicable law."
        ],
        [
          "Article 8 (Content and intellectual property)",
          "Users generally retain rights to their own content. Perabel processes it only as needed to display or transmit it and provide the service. Perabel software, design and branding and third-party materials remain subject to their respective rights holders."
        ],
        [
          "Article 9 (Termination and privacy)",
          "Users may stop using the service or request account closure and personal data deletion under applicable law. Signing out is distinct from closing an account. Actual closure procedures and retention/deletion conditions will be disclosed in the finalized privacy policy."
        ],
        [
          "Article 10 (Liability and disputes)",
          "Liability follows applicable law. These terms do not waive statutory user rights or the operator's liability for intentional or negligent acts. Parties should first seek an amicable resolution; otherwise applicable law and jurisdiction rules apply."
        ],
        [
          "Article 11 (Changes and effective date)",
          "Significant revisions will be clearly announced before application and legally required acceptance obtained. This draft takes effect only after operator details, contact and appeal procedures, effective date and acceptance process are confirmed."
        ]
      ]
    },
    "ja": {
      "title": "利用規約",
      "note": "改訂案・運営者による必要事項の確認前は正式施行されません。",
      "sections": [
        [
          "第1条（目的・適用範囲）",
          "本規約はPerabelのウェブオンラインゲーム、一人用ゲーム、ロビー、ルーム、観戦、チャットなどの利用条件と運営者・利用者の権利義務を定めます。"
        ],
        [
          "第2条（利用契約とアカウント）",
          "公開機能はゲストでも利用でき、ルーム作成・参加やアカウント別機能にはGoogleログインが必要な場合があります。必要な告知と同意手続により利用契約が成立します。他人のアカウント利用やなりすましを禁止し、不正利用に気づいた場合は運営者に連絡してください。"
        ],
        [
          "第3条（サービス）",
          "オンライン対局、ルーム、観戦、チャット、Petrisなどの一人用ゲームを提供します。ゲームごとのルールや利用可能な機能は画面で案内します。ホストは付与された権限の範囲で管理し、他人の権利を侵害してはなりません。"
        ],
        [
          "第4条（義務と禁止行為）",
          "不正ツール、無許可のマクロ・ボット、対局操作、不正アクセス、脆弱性の悪用、妨害、なりすまし、暴言、嫌がらせ、差別、スパム、無断の個人情報公開、違法な投稿を禁止します。正当なアクセシビリティ機能やゲームで許可された機能を一律に禁止するものではありません。"
        ],
        [
          "第5条（利用制限と異議申立て）",
          "違反に応じて警告、チャット・ルーム制限、一時停止等の必要な措置を行う場合があります。緊急の安全確保や被害防止では先に措置を行い、可能な範囲で理由、期間、異議申立て方法を通知します。連絡先・手続は正式施行前に確定します。"
        ],
        [
          "第6条（保守・障害・結果）",
          "対戦結果はサーバーで確認された状態とゲームルールに従います。保守や更新時に新規ルーム・ゲーム開始が制限され、障害によりゲームが中断したり結果が確定しない場合があります。運営者は重要な変更の告知と復旧に努めます。"
        ],
        [
          "第7条（料金と広告）",
          "無料で提供される機能に別途利用料はかかりません。広告が表示される場合があり、外部広告主のサービスには各提供者の条件が適用されます。有料商品を導入する場合、価格、提供条件、決済、返金、撤回等について法令に従って案内します。"
        ],
        [
          "第8条（コンテンツと知的財産）",
          "利用者の投稿の権利は原則として投稿者に帰属し、表示・送信などサービス提供に必要な範囲で処理します。Perabelのソフトウェア、デザイン、ブランドおよび第三者素材は各権利者の権利に従います。"
        ],
        [
          "第9条（終了と個人情報）",
          "利用者は利用を中止し、適用法令に基づき退会や個人情報削除を請求できます。ログアウトと退会は異なります。退会手続や保存・削除条件は正式なプライバシーポリシーで案内します。"
        ],
        [
          "第10条（責任と紛争）",
          "責任は適用法令に従い、運営者の故意・過失による法的責任や利用者の法定権利を排除しません。紛争は協議を優先し、解決しない場合は適用法令と管轄規定に従います。"
        ],
        [
          "第11条（変更と施行）",
          "重要な変更は適用前に告知し、法令上必要な同意を取得します。本改訂案は運営者情報、問い合わせ・異議申立て手続、施行日、同意方法の確定後に正式適用します。"
        ]
      ]
    }
  }
};
