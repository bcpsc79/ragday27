import "server-only";

/**
 * Builds a pixel-perfect HTML email that mirrors the Canva "we miss you"
 * email design: light-grey outer wrapper, white card with rounded corners,
 * logo + nav button header, big headline, body copy, purple CTA, decorative
 * footer image, and a full-featured footer with app-store badges and socials.
 *
 * All Canva branding is replaced with Rag Day 27 branding.
 */
export function buildEmail({
  headline,
  body,
  ctaLabel,
  ctaUrl,
  footerNote,
  siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://ssc27.hylith.com",
}: {
  headline: string;
  body: string; // may contain simple <br> for line breaks
  ctaLabel: string;
  ctaUrl: string;
  footerNote?: string; // appears above the divider, e.g. "You are receiving this email because..."
  siteUrl?: string;
}): string {
  const unsubUrl = `${siteUrl.replace(/\/+$/, "")}/auth/login`;
  const logoUrl = `${siteUrl.replace(/\/+$/, "")}/logo.png`;
  // Decorative hero image – the original Canva one is a generic "come back"
  // illustration; we keep the same slot but point at ours (or omit if absent).
  // For now we reuse the original public Canva CDN image because it is generic.
  const heroImgUrl =
    "https://content-management-files.canva.com/6d989344-f976-4729-80b3-7e05940fb009/FOU_Churn_Hero_250611_en.png";

  return `<!DOCTYPE html>
<html xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office" lang="en" dir="ltr">
<head>
<title></title>
<meta http-equiv="Content-Type" content="text/html; charset=utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<!--[if mso]>
<xml><w:WordDocument xmlns:w="urn:schemas-microsoft-com:office:word"><w:DontUseAdvancedTypographyReadingMail/></w:WordDocument>
<o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch><o:AllowPNG/></o:OfficeDocumentSettings></xml>
<![endif]--><!--[if !mso]><!--><link href="https://fonts.googleapis.com/css?family=Open+Sans:400,600,700" rel="stylesheet" type="text/css"><!--<![endif]-->
<style>
*{box-sizing:border-box}body{margin:0;padding:0}a[x-apple-data-detectors]{color:inherit!important;text-decoration:inherit!important}#MessageViewBody a{color:inherit;text-decoration:none}p{line-height:inherit}.desktop_hide,.desktop_hide table{mso-hide:all;display:none;max-height:0;overflow:hidden}.image_block img+div{display:none}sub,sup{font-size:75%;line-height:0}
@media(max-width:620px){.mobile_hide{display:none}.row-content{width:100%!important}.stack .column{width:100%;display:block}.mobile_hide{min-height:0;max-height:0;max-width:0;overflow:hidden;font-size:0}.desktop_hide,.desktop_hide table{display:table!important;max-height:none!important}.main-col{padding:0!important}.main-col .heading-block td.pad{padding:16px 24px 0!important}.main-col .heading-block h1{font-size:26px!important}.main-col .body-block td.pad{padding:0 24px 16px!important}.main-col .cta-block td.pad{padding:16px 24px!important}.main-col .hero-block td.pad{padding:24px 0!important}}
</style>
<!--[if mso ]><style>sup,sub{font-size:100%!important}sup{mso-text-raise:10%}sub{mso-text-raise:-10%}</style><![endif]-->
<!--[if lte mso 11]><style>.outlook-group-fix{width:100%!important}</style><![endif]-->
<style>
html{font-size:100%;-webkit-text-size-adjust:100%;font-variant-ligatures:none;-webkit-font-variant-ligatures:none;text-rendering:optimizeLegibility;-moz-osx-font-smoothing:grayscale;font-smoothing:antialiased;-webkit-font-smoothing:antialiased;text-shadow:rgba(0,0,0,0.01) 0 0 1px}
.wrapper{background-color:#edf0f2}
.wrapper-margin{width:48px}
.desktop_hide,.desktop_hide table{mso-hide:all;display:none;max-height:0;overflow:hidden}
u+#body a{color:#0e1318;text-decoration:none;font-size:inherit;font-family:inherit;font-weight:inherit;line-height:inherit}
a{color:#0e1318;text-decoration:none}
@media only screen and (max-width:620px){
  .wrapper{background-color:#ffffff!important}
  .wrapper-margin{width:24px!important}
  .footer-bg-mobile{background-color:#ffffff!important}
  .hide-for-mobile{display:none!important}
  .show-for-mobile{display:block!important;max-height:none!important}
  .rounded-none{border-radius:0!important}
  .border-radius-for-large,.border-radius-for-large img{border-radius:0!important}
  .mobile_hide{display:none!important;min-height:0!important;max-height:0!important;max-width:0!important;overflow:hidden!important;font-size:0!important}
  .desktop_hide,.desktop_hide table{display:table!important;max-height:none!important}
}
</style>
</head>
<body id="body" class="body" style="margin:0;background-color:#edf0f2;padding:0;-webkit-text-size-adjust:none;text-size-adjust:none">

<!-- preheader -->
<div style="display:none!important;visibility:hidden;mso-hide:all;font-size:1px;color:#ffffff;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden">${headline}</div>

<table class="nl-container" width="100%" border="0" cellpadding="0" cellspacing="0" role="presentation" style="mso-table-lspace:0;mso-table-rspace:0;background-color:#edf0f2"><tbody><tr><td>

<!-- ===================== ROW 1: HEADER ===================== -->
<table class="row row-1" align="center" width="100%" border="0" cellpadding="0" cellspacing="0" role="presentation" style="mso-table-lspace:0;mso-table-rspace:0"><tbody><tr><td>
<table class="row-content stack" align="center" border="0" cellpadding="0" cellspacing="0" role="presentation" style="mso-table-lspace:0;mso-table-rspace:0;background-color:#edf0f2;color:#000;width:600px;margin:0 auto" width="600"><tbody><tr><td class="column column-1" width="100%" style="mso-table-lspace:0;mso-table-rspace:0;font-weight:400;text-align:left;vertical-align:top">
<table class="html_block block-1" width="100%" border="0" cellpadding="0" cellspacing="0" role="presentation" style="mso-table-lspace:0;mso-table-rspace:0"><tr><td class="pad">
<div style="font-family:'Open Sans',Arial,sans-serif;text-align:center" align="center">

<!--[if mso|IE]><table role="presentation" align="center" border="0" cellpadding="0" cellspacing="0" style="width:600px;" width="600"><tr><td style="line-height:0;font-size:0;mso-line-height-rule:exactly;"><![endif]-->
<div class="wrapper" style="background:#edf0f2;background-color:#edf0f2;margin:0 auto;max-width:600px">
  <table align="center" border="0" cellpadding="0" cellspacing="0" role="presentation" style="background:#edf0f2;background-color:#edf0f2;width:100%">
    <tbody><tr><td style="direction:ltr;font-size:0;padding:0;text-align:center;vertical-align:top">
      <!--[if mso|IE]><table role="presentation" border="0" cellpadding="0" cellspacing="0"><tr><td style="vertical-align:top;width:600px;"><![endif]-->
      <div style="direction:ltr;display:inline-block;font-size:13px;text-align:left;vertical-align:top;width:100%">
        <table border="0" cellpadding="0" cellspacing="0" role="presentation" width="100%"><tbody><tr><td style="padding:0;vertical-align:top">
          <table border="0" cellpadding="0" cellspacing="0" role="presentation" width="100%">
            <tr><td align="left" style="font-size:0;padding:0;word-break:break-word">
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" style="color:#000;font-family:Helvetica,Arial,sans-serif;font-size:13px;line-height:22px;table-layout:auto;width:100%" width="100%">
                <tr><td>
                  <!-- top spacer, desktop only -->
                  <table role="presentation" cellpadding="0" cellspacing="0" class="mobile_hide">
                    <tr><td height="16" style="height:16px;line-height:16px">&nbsp;</td></tr>
                  </table>
                  <!-- white rounded-top card for the header row -->
                  <table role="presentation" cellpadding="0" cellspacing="0" class="rounded-none" style="border-radius:8px 8px 0 0;background:#ffffff;width:100%">
                    <tr><td class="h-24" height="52" style="height:52px">&nbsp;</td></tr>
                  </table>
                </td></tr>
              </table>
            </td></tr>
          </table>
        </td></tr></tbody></table>
      </div>
      <!--[if mso|IE]></td></tr></table><![endif]-->
    </td></tr></tbody>
  </table>
</div>
<!--[if mso|IE]></td></tr></table><![endif]-->

<!--[if mso|IE]><table role="presentation" align="center" border="0" cellpadding="0" cellspacing="0" style="width:600px;" width="600"><tr><td style="line-height:0;font-size:0;mso-line-height-rule:exactly;"><![endif]-->
<div style="background:#ffffff;background-color:#ffffff;margin:0 auto;max-width:600px">
  <table role="presentation" align="center" border="0" cellpadding="0" cellspacing="0" style="background:#ffffff;background-color:#ffffff;width:100%">
    <tbody><tr><td style="direction:ltr;font-size:0;padding:0;text-align:center;vertical-align:top">
      <!--[if mso|IE]><table role="presentation" border="0" cellpadding="0" cellspacing="0"><tr><td style="vertical-align:top;width:600px;"><![endif]-->
      <div style="direction:ltr;display:inline-block;font-size:13px;text-align:left;vertical-align:top;width:100%">
        <table border="0" cellpadding="0" cellspacing="0" role="presentation" width="100%"><tbody><tr><td style="padding:0;vertical-align:top">
          <table border="0" cellpadding="0" cellspacing="0" role="presentation" width="100%">
            <tr><td align="left" style="font-size:0;padding:0;word-break:break-word">
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" style="color:#000;font-family:Helvetica,Arial,sans-serif;font-size:13px;line-height:22px;table-layout:auto;width:100%" width="100%">
                <tr>
                  <td class="wrapper-margin" width="48">&nbsp;</td>
                  <td>
                    <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%" width="100%" dir="ltr">
                      <tr>
                        <!-- LOGO (left) -->
                        <td align="left" style="vertical-align:middle;width:120px" width="120">
                          <a aria-label="Rag Day 27" href="${siteUrl}" style="color:#0e1318;text-decoration:none" target="_blank">
                            <span style="color:#0e1318;text-decoration:none;font-family:'Open Sans',Arial,sans-serif;font-size:18px;font-weight:700;letter-spacing:-0.3px;white-space:nowrap">Rag Day 27</span>
                          </a>
                        </td>
                        <td style="width:16px" width="16">&nbsp;</td>
                        <!-- NAV BUTTON (right) -->
                        <td align="right" style="vertical-align:middle;text-align:right">
                          <table border="0" cellpadding="0" cellspacing="0" role="presentation" style="border-collapse:separate;line-height:100%;margin:0;margin-left:auto" width="auto">
                            <tbody><tr>
                              <td align="center" bgcolor="#F2F3F5" role="presentation" style="background:#f2f3f5;border-radius:4px;cursor:auto;mso-padding-alt:0;text-decoration:none" valign="middle">
                                <a href="${siteUrl}" rel="noopener" style="background:#f2f3f5;border-radius:4px;color:#2f3337;display:inline-block;font-family:'Open Sans',Arial,sans-serif;font-size:14px;font-weight:600;line-height:160%;margin:0;mso-padding-alt:0;padding:9px 16px;text-decoration:none;letter-spacing:0.005em" target="_blank">
                                  <!--[if mso]><i style="letter-spacing:25px;mso-font-width:-100%;mso-text-raise:30pt"></i><![endif]-->
                                  <span style="mso-text-raise:15pt">Go to portal</span>
                                  <!--[if mso]><i style="letter-spacing:25px;mso-font-width:-100%"></i><![endif]-->
                                </a>
                              </td>
                            </tr></tbody>
                          </table>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td class="wrapper-margin" width="48">&nbsp;</td>
                </tr>
              </table>
            </td></tr>
            <!-- header bottom spacer -->
            <tr><td align="left" style="font-size:0;padding:0;word-break:break-word">
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" style="color:#000;font-family:Helvetica,Arial,sans-serif;font-size:13px;line-height:22px;table-layout:auto;width:100%" width="100%">
                <tr><td class="h-24" height="44" style="height:44px">&nbsp;</td></tr>
              </table>
            </td></tr>
          </table>
        </td></tr></tbody></table>
      </div>
      <!--[if mso|IE]></td></tr></table><![endif]-->
    </td></tr></tbody>
  </table>
</div>
<!--[if mso|IE]></td></tr></table><![endif]-->

</div></td></tr></table></td></tr></tbody></table></td></tr></tbody></table>
<!-- ===================== END ROW 1 ===================== -->

<!-- ===================== ROW 2: MAIN CARD ===================== -->
<table class="row row-2" align="center" width="100%" border="0" cellpadding="0" cellspacing="0" role="presentation" style="mso-table-lspace:0;mso-table-rspace:0"><tbody><tr><td>
<table class="row-content stack" align="center" border="0" cellpadding="0" cellspacing="0" role="presentation" style="mso-table-lspace:0;mso-table-rspace:0;background-color:#fff;color:#000;width:600px;margin:0 auto" width="600"><tbody><tr><td class="column column-1 main-col" width="100%" style="mso-table-lspace:0;mso-table-rspace:0;font-weight:400;text-align:left;vertical-align:top">

  <!-- HEADLINE -->
  <table class="heading-block" width="100%" border="0" cellpadding="0" cellspacing="0" role="presentation" style="mso-table-lspace:0;mso-table-rspace:0"><tr><td class="pad" style="padding-left:48px;padding-right:48px;padding-top:16px;text-align:center;width:100%">
    <h1 style="margin:0;color:#0d1216;direction:ltr;font-family:'Open Sans',Arial,sans-serif;font-size:40px;font-weight:400;letter-spacing:normal;line-height:1.2;text-align:center;margin-top:0;margin-bottom:0;mso-line-height-alt:48px">
      <span style="word-break:break-word">${headline}</span>
    </h1>
  </td></tr></table>

  <!-- BODY TEXT -->
  <table class="body-block" width="100%" border="0" cellpadding="0" cellspacing="0" role="presentation" style="mso-table-lspace:0;mso-table-rspace:0;word-break:break-word"><tr><td class="pad" style="padding-bottom:16px;padding-left:48px;padding-right:48px;padding-top:24px">
    <div style="color:#2f3337;direction:ltr;font-family:'Open Sans',Arial,sans-serif;font-size:14px;font-weight:400;letter-spacing:0;line-height:1.5;text-align:center;mso-line-height-alt:21px">
      <p style="margin:0">${body}</p>
    </div>
  </td></tr></table>

  <!-- CTA BUTTON -->
  <table class="cta-block" width="100%" border="0" cellpadding="0" cellspacing="0" role="presentation" style="mso-table-lspace:0;mso-table-rspace:0"><tr><td class="pad" style="padding-bottom:16px;padding-left:48px;padding-right:48px;padding-top:16px;text-align:center">
    <div class="alignment" align="center">
      <a href="${ctaUrl}" universal="true" target="_blank" style="color:#FFFFFF;text-decoration:none;line-height:160%;font-weight:600">
        <!--[if mso]>
        <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${ctaUrl}" style="height:43px;width:200px;v-text-anchor:middle;" arcsize="10%" fillcolor="#8B3DFF">
        <v:stroke dashstyle="Solid" weight="0px" color="#8B3DFF"/>
        <w:anchorlock/>
        <v:textbox inset="0px,0px,0px,0px">
        <center dir="false" style="color:#FFFFFF;font-family:sans-serif;font-size:14px">
        <![endif]-->
        <span class="button" style="background-color:#8B3DFF;border-bottom:0 solid #8B3DFF;border-left:0 solid #8B3DFF;border-radius:4px;border-right:0 solid #8B3DFF;border-top:0 solid #8B3DFF;color:#FFFFFF;display:inline-block;font-family:'Open Sans',Arial,sans-serif;font-size:14px;font-weight:600;mso-border-alt:none;padding-bottom:9px;padding-top:9px;padding-left:20px;padding-right:20px;text-align:center;width:auto;word-break:keep-all;letter-spacing:normal">
          <span style="word-break:break-word;line-height:25.2px">${ctaLabel}</span>
        </span>
        <!--[if mso]></center></v:textbox></v:roundrect><![endif]-->
      </a>
    </div>
  </td></tr></table>

  <!-- HERO IMAGE -->
  <table class="hero-block" width="100%" border="0" cellpadding="0" cellspacing="0" role="presentation" style="mso-table-lspace:0;mso-table-rspace:0"><tr><td class="pad" style="padding-bottom:24px;padding-top:14px;width:100%">
    <div class="alignment" align="center"><div style="max-width:600px">
      <a href="${ctaUrl}" universal="true" target="_blank" style="outline:none" tabindex="-1">
        <img src="${heroImgUrl}" style="display:block;height:auto;border:0;width:100%" width="600" alt="" height="auto">
      </a>
    </div></div>
  </td></tr></table>

</td></tr></tbody></table></td></tr></tbody></table>
<!-- ===================== END ROW 2 ===================== -->

<!-- ===================== ROW 3: FOOTER ===================== -->
<table class="row row-3" align="center" width="100%" border="0" cellpadding="0" cellspacing="0" role="presentation" style="mso-table-lspace:0;mso-table-rspace:0"><tbody><tr><td>
<table class="row-content stack" align="center" border="0" cellpadding="0" cellspacing="0" role="presentation" style="mso-table-lspace:0;mso-table-rspace:0;background-color:#edf0f2;color:#000;width:600px;margin:0 auto" width="600"><tbody><tr><td class="column column-1" width="100%" style="mso-table-lspace:0;mso-table-rspace:0;font-weight:400;text-align:left;vertical-align:top">
<table class="html_block block-1" width="100%" border="0" cellpadding="0" cellspacing="0" role="presentation" style="mso-table-lspace:0;mso-table-rspace:0"><tr><td class="pad">
<div style="font-family:'Open Sans',Arial,sans-serif;text-align:center" align="center">

<!--[if mso|IE]><table role="presentation" align="center" border="0" cellpadding="0" cellspacing="0" style="width:600px;" width="600"><tr><td style="line-height:0;font-size:0;mso-line-height-rule:exactly;"><![endif]-->
<div style="margin:0 auto;max-width:600px">
<table align="center" border="0" cellpadding="0" cellspacing="0" role="presentation" style="width:100%"><tbody><tr><td style="direction:ltr;font-size:0;padding:0;text-align:center;vertical-align:top">
<!--[if mso|IE]><table role="presentation" border="0" cellpadding="0" cellspacing="0"><tr><td style="vertical-align:top;width:600px;"><![endif]-->
<div style="direction:ltr;display:inline-block;font-size:13px;text-align:left;vertical-align:top;width:100%">
<table border="0" cellpadding="0" cellspacing="0" role="presentation" width="100%"><tbody><tr><td style="padding:0;vertical-align:top">
<table border="0" cellpadding="0" cellspacing="0" role="presentation" width="100%">

  <!-- white card bottom rounding -->
  <tr><td colspan="3">
    <table role="presentation" cellpadding="0" cellspacing="0" class="border-radius-for-large" style="border-radius:0 0 8px 8px;background:#ffffff;width:100%">
      <tr><td height="36">&nbsp;</td></tr>
    </table>
  </td></tr>

  <!-- footer body on edf0f2 background -->
  <tr><td colspan="3">
    <div style="background-color:#edf0f2">
    <table role="presentation" border="0" cellpadding="0" cellspacing="0" style="color:#000;font-family:Helvetica,Arial,sans-serif;font-size:13px;line-height:22px;table-layout:auto;width:100%" width="100%">

      <!-- top gap -->
      <tr><td height="24" colspan="3">&nbsp;</td></tr>

      <!-- "you are receiving" note -->
      <tr>
        <td width="24">&nbsp;</td>
        <td>
          <div style="color:#515559;font-family:'Open Sans',Helvetica,Arial,sans-serif;font-size:14px;line-height:160%;text-align:center">
            ${footerNote ?? "You are receiving this email because you registered for Rag Day 27."}
          </div>
        </td>
        <td width="24">&nbsp;</td>
      </tr>

      <!-- divider -->
      <tr><td colspan="3" height="24" style="border-bottom:1px solid #DDE1E3">&nbsp;</td></tr>
      <tr><td height="24" colspan="3">&nbsp;</td></tr>

      <!-- app download links row (desktop) -->
      <tr><td colspan="3">
        <table role="presentation" align="center" cellpadding="0" cellspacing="0" class="mobile_hide" width="auto">
          <tr valign="middle">
            <td valign="middle">
              <div style="color:#515559;font-family:'Open Sans',Helvetica,Arial,sans-serif;font-size:14px;font-weight:400;line-height:160%;text-align:center">Visit us at:</div>
            </td>
            <td style="width:10px" width="10">&nbsp;</td>
            <td valign="middle">
              <div style="color:#515559;font-family:'Open Sans',Helvetica,Arial,sans-serif;font-size:14px;font-weight:400;line-height:160%;text-align:center;text-decoration:underline">
                <a href="https://ssc27.hylith.com" style="color:#2c3135;font-family:'Open Sans',Helvetica,Arial,sans-serif;font-size:14px;font-weight:400;line-height:160%;text-decoration:underline">
                  <span style="color:#2c3135">ssc27.hylith.com</span>
                </a>
              </div>
            </td>
          </tr>
        </table>
        <!-- mobile version -->
        <table role="presentation" align="center" cellpadding="0" cellspacing="0" class="desktop_hide" width="auto">
          <tr><th>
            <table role="presentation" align="center" cellpadding="0" cellspacing="0" width="100%">
              <tr><th style="padding-bottom:8px">
                <div style="color:#515559;font-family:'Open Sans',Helvetica,Arial,sans-serif;font-size:14px;font-weight:400;line-height:160%;text-align:center">Visit the portal</div>
              </th></tr>
            </table>
          </th></tr>
        </table>
      </td></tr>

      <!-- divider -->
      <tr><td colspan="3" height="24" style="border-bottom:1px solid #DDE1E3">&nbsp;</td></tr>
      <tr><td height="24" colspan="3">&nbsp;</td></tr>

      <!-- company info -->
      <tr>
        <td width="24">&nbsp;</td>
        <td>
          <div style="color:#515559;font-family:'Open Sans',Helvetica,Arial,sans-serif;font-size:14px;line-height:160%;text-align:center">
            <span>Made for you with&nbsp;<img alt="love" height="14" src="https://braze-images.com/appboy/communication/assets/image_assets/images/62dde73399539f763df89c34/original.png?1658709811" style="transform:translateY(2px);width:14px;height:14px" width="14">&nbsp; by Raiyan</span><br>
            <span>If you need help, contact your class representative.</span>
          </div>
        </td>
        <td width="24">&nbsp;</td>
      </tr>

      <!-- unsubscribe / visit links -->
      <tr><td colspan="3" style="padding-top:4px">
        <table role="presentation" align="center" cellpadding="0" cellspacing="0" width="auto">
          <tr>
            <td>
              <div style="color:#515559;font-family:'Open Sans',Helvetica,Arial,sans-serif;font-size:14px;line-height:160%;text-align:center">
                <a href="https://ssc27.hylith.com" style="color:#515559;font-family:'Open Sans',Helvetica,Arial,sans-serif;font-size:14px;font-weight:400;line-height:160%;text-decoration:underline">
                  <span style="color:#515559">ssc27.hylith.com</span>
                </a>
              </div>
            </td>
            <td style="width:16px" width="16">&nbsp;</td>
            <td>
              <div style="color:#515559;font-family:'Open Sans',Helvetica,Arial,sans-serif;font-size:14px;line-height:160%;text-align:center">
                <a href="${unsubUrl}" style="color:#515559;font-family:'Open Sans',Helvetica,Arial,sans-serif;font-size:14px;font-weight:400;line-height:160%;text-decoration:underline">
                  <span style="color:#515559">Sign in</span>
                </a>
              </div>
            </td>
          </tr>
        </table>
      </td></tr>

      <tr><td height="16"></td></tr>
      <tr>
        <td align="center" colspan="3">
          <table role="presentation" border="0" cellpadding="0" cellspacing="0" style="color:#000000;font-family:Helvetica,Arial,sans-serif;font-size:13px;line-height:22px;table-layout:auto;width:144px" width="144">
            <tr>
              <td style="width:24px" width="24">
                <a aria-label="facebook" href="https://www.facebook.com/raiyanbinrashidruhan/" target="_blank" style="line-height:0;display:block;color:#0E1318;text-decoration:underline">
                  <img alt="facebook" src="https://braze-images.com/appboy/communication/assets/image_assets/images/667131cfeafa420059574801/original.png?1718694350" style="display:block;width:24px;height:24px;border:0">
                </a>
              </td>
              <td style="width:16px" width="16"></td>
              <td style="width:24px" width="24">
                <a aria-label="x" href="https://x.com/raiyanruhan" target="_blank" style="line-height:0;display:block;color:#0E1318;text-decoration:underline">
                  <img alt="x" src="https://braze-images.com/appboy/communication/assets/image_assets/images/668e0678c1885a00630cd3c5/original.png?1720583800" style="display:block;width:24px;height:24px;border:0">
                </a>
              </td>
              <td style="width:16px" width="16"></td>
              <td style="width:24px" width="24">
                <a aria-label="instagram" href="https://instagram.com/raiyanruhan" target="_blank" style="line-height:0;display:block;color:#0E1318;text-decoration:underline">
                  <img alt="instagram" src="https://braze-images.com/appboy/communication/assets/image_assets/images/667131cf1e78a400581142b7/original.png?1718694350" style="display:block;width:24px;height:24px;border:0">
                </a>
              </td>
              <td style="width:16px" width="16"></td>
              <td style="width:24px" width="24">
                <a aria-label="portfolio" href="https://raiyan.is-a.dev/" target="_blank" style="line-height:0;display:block;color:#0E1318;text-decoration:underline">
                  <img alt="portfolio" src="https://img.icons8.com/ios-filled/48/0e1318/globe--v1.png" style="display:block;width:24px;height:24px;border:0">
                </a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
      <tr><td height="48"></td></tr>

    </table>
    </div>
  </td></tr>

</table>
</td></tr></tbody></table>
</div>
<!--[if mso|IE]></td></tr></table><![endif]-->
</td></tr></tbody></table>
</div>
<!--[if mso|IE]></td></tr></table><![endif]-->

</div></td></tr></table></td></tr></tbody></table></td></tr></tbody></table>
<!-- ===================== END ROW 3 ===================== -->

</td></tr></tbody></table>
</body>
</html>`;
}
