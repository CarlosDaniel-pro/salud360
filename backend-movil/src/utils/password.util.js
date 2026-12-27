const bcrypt = require('bcryptjs');

const PATRON_HASH_BCRYPT =
    /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;

const rondasConfiguradas = Number.parseInt(
    process.env.BCRYPT_ROUNDS || '12',
    10
);

const BCRYPT_ROUNDS =
    Number.isInteger(rondasConfiguradas) &&
    rondasConfiguradas >= 10 &&
    rondasConfiguradas <= 14 ?
    rondasConfiguradas :
    12;

function esHashBcrypt(valor) {
    return (
        typeof valor === 'string' &&
        PATRON_HASH_BCRYPT.test(valor)
    );
}

async function cifrarContrasena(password) {
    if (
        typeof password !== 'string' ||
        password.length === 0
    ) {
        throw new Error(
            'La contraseña no puede estar vacía'
        );
    }

    return bcrypt.hash(password, BCRYPT_ROUNDS);
}

async function verificarContrasena(
    password,
    hashGuardado
) {
    if (
        typeof password !== 'string' ||
        !esHashBcrypt(hashGuardado)
    ) {
        return false;
    }

    return bcrypt.compare(password, hashGuardado);
}

module.exports = {
    BCRYPT_ROUNDS,
    cifrarContrasena,
    esHashBcrypt,
    verificarContrasena
};