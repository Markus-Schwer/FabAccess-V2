/**
 * Jest-only stub for the ESM-only `file-type` package (a dependency of
 * @xhmikosr/decompress). Jest 29's CJS runtime cannot resolve file-type's
 * `exports` map (it only exposes an `import` condition), so tests map it here.
 *
 * The test fixtures are all zip archives, so returning the zip type is
 * sufficient; the actual extraction and zip-slip handling still run through
 * the real @xhmikosr/decompress + @xhmikosr/decompress-unzip code.
 */
module.exports.fileTypeFromBuffer = async () => ({ ext: 'zip', mime: 'application/zip' });
module.exports.fileTypeFromFile = async () => ({ ext: 'zip', mime: 'application/zip' });
module.exports.fileTypeFromStream = async () => ({ ext: 'zip', mime: 'application/zip' });
