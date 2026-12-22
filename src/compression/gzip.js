let decode = null;

export function registerGzipDecoder(decoder) {
  decode = decoder;
}

export function decodeGzip(data) {
  if (decode) {
    return decode(data);
  } else {
    throw new Error(
      'Unable to decode gzip data without a decoder, see registerGzipDecoder()',
    );
  }
}
