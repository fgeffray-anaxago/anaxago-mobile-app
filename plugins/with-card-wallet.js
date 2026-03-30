/**
 * Expo config plugin for Card Wallet provisioning.
 *
 * iOS:  Adds PassKit framework + payment-pass-provisioning entitlement
 * Android: Adds TapAndPay SDK dependency
 */
const { withEntitlementsPlist, withXcodeProject, withAppBuildGradle } = require('expo/config-plugins');

function withCardWalletIosEntitlements(config) {
  return withEntitlementsPlist(config, (mod) => {
    // Required for in-app provisioning of payment cards to Apple Wallet
    mod.modResults['com.apple.developer.payment-pass-provisioning'] = true;
    return mod;
  });
}

function withCardWalletIosFramework(config) {
  return withXcodeProject(config, (mod) => {
    const project = mod.modResults;
    const targetKey = project.getFirstTarget().uuid;

    // Add PassKit.framework if not already linked
    const frameworks = project.pbxFrameworksBuildPhaseObj(targetKey);
    if (frameworks) {
      const files = frameworks.files || [];
      const hasPassKit = files.some((f) => {
        const ref = project.pbxBuildFileObj(f.value);
        return ref && ref.fileRef_comment === 'PassKit.framework';
      });
      if (!hasPassKit) {
        project.addFramework('PassKit.framework', { weak: false });
      }
    }

    return mod;
  });
}

function withCardWalletAndroid(config) {
  return withAppBuildGradle(config, (mod) => {
    const contents = mod.modResults.contents;

    // Add Google TapAndPay SDK dependency
    const tapAndPayDep = "    implementation 'com.google.android.gms:play-services-tapandpay:19.0.1'";

    if (!contents.includes('play-services-tapandpay')) {
      mod.modResults.contents = contents.replace(
        /dependencies\s*\{/,
        `dependencies {\n${tapAndPayDep}`,
      );
    }

    return mod;
  });
}

module.exports = function withCardWallet(config) {
  config = withCardWalletIosEntitlements(config);
  config = withCardWalletIosFramework(config);
  config = withCardWalletAndroid(config);
  return config;
};
