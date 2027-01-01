const MAX = 666;

function readVarint(buffer, offset) {
    let result = 0;
    let shift = 0;
    let pos = offset;

    while (true) {
        if (pos >= buffer.length) break;
        const byte = buffer[pos];
        const value = byte & 0x7F;
        result |= value << shift;

        pos++;

        if ((byte & 0x80) === 0) break;

        shift += 7;
    }

    return { value: result };
}

function parseField6(buffer) {
    for (let i = 0; i < MAX; i++) {
        if (buffer[i] === 0x32) {

            const { value } = readVarint(buffer, i + 1);


            if (value > 12000) {

                buffer[i] = 0x7A;
                return true;
            }
        }
    }
}

const body = $response.body;
if (parseField6(body)) {
  $done({ body });
} else {
  $done({});
}
