import './Footer.css'
import facebookLogo from '../assets/facebook-icon.png'
import instagramLogo from '../assets/instagram-icon.png'
import choreoLogo from '../assets/choreo-logo-white.svg'

function Footer() {

    return (
        <footer className='footer'>
            <div className='socials'>
                <a href="https://www.facebook.com/DaytOn1Salsa" target='_blank' rel='noreferrer' aria-label='DaytOn1 Salsa on Facebook'>
                    <img src={facebookLogo} alt="" className='social-logos' />
                </a>
                <a href="https://www.instagram.com/dayton1salsa/" target='_blank' rel='noreferrer' aria-label='DaytOn1 Salsa on Instagram'>
                    <img src={instagramLogo} alt="" className='social-logos' />
                </a>
            </div>
            <div className='ownership'>
                <p className='copyright'>&copy; {new Date().getFullYear()} DaytOn1 Salsa</p>
                <a href="https://icanoki.com/" target='_blank' rel='noreferrer' className='powered'><span>Powered by</span><img src={choreoLogo} alt='Choreo' /></a>
            </div>
        </footer>
    );
}

export default Footer