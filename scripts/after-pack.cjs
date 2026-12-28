/** Locks down the Electron binary, then signs the finished Mac app ad hoc so it opens on Apple Silicon. */
const { execFileSync } = require('node:child_process')
const { join } = require('node:path')

exports.default = async function afterPack(context) {
  // The two halves of a universal build must stay identical until they are merged.
  if (/-temp$/.test(context.appOutDir)) return
  const { FuseV1Options, FuseVersion } = await import('@electron/fuses')
  await context.packager.addElectronFuses(context, {
    version: FuseVersion.V1,
    // Stays on: Prelight stands in for Node when Claude Code or Codex starts its tools.
    [FuseV1Options.RunAsNode]: true,
    [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
    [FuseV1Options.OnlyLoadAppFromAsar]: true,
    [FuseV1Options.GrantFileProtocolExtraPrivileges]: false,
  })
  if (context.electronPlatformName !== 'darwin') return
  const app = join(context.appOutDir, `${context.packager.appInfo.productFilename}.app`)
  execFileSync('codesign', ['--force', '--deep', '--sign', '-', app], { stdio: 'inherit' })
  execFileSync('codesign', ['--verify', '--deep', '--strict', app], { stdio: 'inherit' })
}
