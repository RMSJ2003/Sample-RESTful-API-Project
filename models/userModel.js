// Built-in node module
const crypto = require('crypto');

const mongoose = require('mongoose');
const validator = require('validator');
const bcrypt = require('bcryptjs');

// name, email, photo (string), password, passwordConfirm

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Please tell us your name'],
        // Not sure to these
        // trim: true,
        // maxlength: [40, 'A user\'s name must have less or equal 40 characters'],
        // minlength: [10, 'A user\'s name must have more or equal 10 characters'],
    },
    // How to validate email in mongoose schema??
    email: {
        type: String,
        required: [true, 'Please provide your email'],
        unique: true,
        lowercase: true, //transform the text to lowercase
        // Validate if the text is in email format (with @)
        validate: [validator.isEmail, 'Provide a valid email']
    },
    photo: String, // photo is mostly optional
    role: {
        type: String,
        // tour guide and lead-guide*
        enum: ['user', 'guide', 'lead-guide', 'admin'],
        default: 'user'
    },
    password: {
        type: String,
        required: [true, 'Please provide a password'],
        minlength: 8, // length of passwords is more important than crazy symbols
        select: false // If we read all users then password field won't show up but if we sign up user it will still show up (encrypted version)
    },
    passwordConfirm: {
        type: String,
        required: [true, 'Please confirm your password'],
        // Custom Validator to confirm password.
        validate: {
            // THIS ONLY WORKS ON CREATE AND SAVE !!! (.save and .create in mongoose)
            // We can't use arrow function cuz we need this keyword
            // A validator function returns a boolean if it's validated
            validator: function (el) {
                // If passwordConfirm == password, from doc
                return el === this.password;
            },
            message: 'Passwords are not the same!'
        }
    },
    passwordChangedAt: Date, // The value of this field will change when someone change the password.
    passwordResetToken: String,
    passwordResetExpires: Date, // timer do reset the password
    active: {
        type: Boolean,
        default: true, //ofc when user is created, active is set to true
        select: false // We set select to false cuz we don't want users to see active field
    }
});

// We put the encryption in the model cuz it's about data and
// we follow fat model and thin controller principle.
// Mongoose, document middleware (presave)
userSchema.pre('save', async function (next) {
    // We only want to encrypt the password if the password field
    // has actually been updated or when it's new.
    if (!this.isModified('password')) return next();

    // Hashing/encryption password using bcrypt.
    // .hash's 2nd param is salt rounds the later the time the more salt rounds it's needed
    // cuz computer becomes powerful time to time. But as of 2025 12 is enought
    // The higher the salt rounds, the higher the CPU intensive.
    // This .hash here is an async version but there is also a sync version.
    this.password = await bcrypt.hash(this.password, 13);

    // We only need this field for validation in the schema's custom validator.
    // Setting this to undefined will not put this to the database.
    // While we set this field to required in the schema. That validation happens in input process,
    // not in the process.
    this.passwordConfirm = undefined;

    next();
});

// Reset password middleware function
userSchema.pre('save', function (next) {
    // If not modified OR the document is new, then return right away and proceed to the middleware
    if (!this.isModified('password') || this.isNew) return next();

    // Sometimes, the creation of token happnes before changePassword timestamp has been created so subtract 1 second.
    this.passwordChangedAt = Date.now() - 1000; // Update last update date 
    next();
});

// Query middleware
// Regular Expressino (RegEx) /^find/ means a string that starts with "find"
userSchema.pre(/^find/, function (next) {
    // "this" points to the current query
    this.find({ active: { $ne: false } });
    next();
});

// Instance methods - Available on all User documents(object)
userSchema.methods.correctPassword = async function (
    candidatePassword,
    userPassword
) {// this keyword points to the currenct document
    return await bcrypt.compare(candidatePassword, userPassword);
};

userSchema.methods.changedPasswordAfter = function (JWTTimestamp) {

    if (this.passwordChangedAt) {
        // The second param of parseInt is the base, which we set to base 10 number
        const changedTimestamp = parseInt(this.passwordChangedAt.getTime() / 1000, 10);
        console.log(changedTimestamp, JWTTimestamp);

        return JWTTimestamp < changedTimestamp; // e.g. iat (issued at / created at) is at time 100 and we changed password at time 200
    }

    // False means NOT changed
    return false; // by default
};

userSchema.methods.createPasswordResetToken = function () {
    // Password reset token should be a random string and it needs to be cryptographically strong just like the password hash
    // Never store this unencrypted token in the database
    const resetToken = crypto.randomBytes(32).toString('hex'); //32 is length, hex makes it a hexadecimal

    // hashing/encrypting resetToken
    this.passwordResetToken = crypto
        .createHash('sha256') // type of hash
        .update(resetToken) // which string?
        .digest('hex'); // type of string

    // We are logging the resetToken as an object cuz this way, we'll se the variable name along with its value
    console.log({ resetToken }, this.passwordResetToken);

    this.passwordResetExpires = Date.now() + 10 * 60 * 1000; // we want the reset password to expire in 10m

    // NOTE: we updated the values for passwordResetToken and passwordResetExpires in the user doc
    // but we didn't save it, cuz we did that in forgotpassword function from authController.js

    return resetToken;
};

const User = mongoose.model('User', userSchema);

module.exports = User;