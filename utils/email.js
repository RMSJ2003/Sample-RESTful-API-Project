const nodemailer = require('nodemailer');

const sendEmail = async options => {
    // NOTE: for development stage it is highly recommended to use fake email send (services?) to check if the email
    // functionality of this app is working: jUST use the generated username and password and host and port from there

    // 1) Create a transporter
    // Transporter is the service that will actually send the email, it's not nodejs that will send the email

    // for example gmail:
    // We didn't use gmail cuz if 500 emails were sent then it will report as spam and we don't want this in the production 
    // The object param is the options which should be in the step 2 of this function
    /*
    const transporter = nodemailer.createTransport({
        service: 'Gmail',
        auth: {
            // The values of these env variables are just templates cuz we will use gmail for this project
            user: process.env.EMAIL_USERNAME, 
            pass: process.env.EMAIL_PASSWORD
        }
        // Activate in gmail "less secure app" options
    });
    */

    // We will use this instead
    const transporter = nodemailer.createTransport({
        host: process.env.EMAIL_HOST,
        port: process.env.EMAIL_PORT,
        auth: {
            // The values of these env variables are just templates cuz we will use gmail for this project
            user: process.env.EMAIL_USERNAME,
            pass: process.env.EMAIL_PASSWORD
        }
    });

    // 2) Define the email options
    const mailOptions = {
        from: 'Richard Sahagun <user@gmail.com>',
        to: options.email, // options.email contains the value that we passed in the sendEmail param
        subject: options.subject,
        text: options.message,
        // html: // we will do this later
    }

    // 3) Actually send the email with nodemailer
    // This will return a promise
    await transporter.sendMail(mailOptions);
};

module.exports = sendEmail;