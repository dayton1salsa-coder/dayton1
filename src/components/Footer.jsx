import { Link, useLocation } from 'react-router-dom';
import './Footer.css'
import facebookLogo from '../assets/facebook-icon.png'
import instagramLogo from '../assets/instagram-icon.png'
import choreoLogo from '../assets/choreo-logo-white.svg'

function Footer() {

    return (
        <div className='footer'>
            <div className='socials'>
                <p className='follow'>follow us:  </p>
                <a href="https://www.facebook.com/DaytOn1Salsa" target='_blank'>
                    <img src={facebookLogo} alt="" className='social-logos' />
                </a>
                <a href="https://www.instagram.com/dayton1salsa/" target='_blank'>
                    <img src={instagramLogo} alt="" className='social-logos' />
                </a>
            </div>
            <div className='ownership'>
                <p className='copyright'>  &copy; {new Date().getFullYear()} DaytOn1 Salsa - All Rights Reserved</p>
                <div className='dev-stuff'>
                    <a href="https://icanoki.com/" target='_blank' rel='noreferrer' className='powered'><span>Powered by</span><img src={choreoLogo} alt='Choreo' /></a>
                </div>
            </div>
        </div>
    );
}

export default Footer